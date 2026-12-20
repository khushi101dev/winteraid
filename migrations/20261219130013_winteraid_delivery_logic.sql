-- winteraid delivery logic


-- =====================================================
-- WinterAid: Delivery Management
-- =====================================================

-- 1. Allow shelter request fulfilment only when
-- the entire requested quantity has been delivered.

CREATE OR REPLACE FUNCTION
winteraid_internal.protect_allocated_request()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
    v_allocated BIGINT;
    v_delivered BIGINT;
BEGIN
    SELECT COALESCE(SUM(quantity), 0)
    INTO v_allocated
    FROM public.allocations
    WHERE request_id = OLD.id
    AND status <> 'Cancelled';

    SELECT COALESCE(SUM(a.quantity), 0)
    INTO v_delivered
    FROM public.allocations a
    JOIN public.deliveries d
        ON d.allocation_id = a.id
    WHERE a.request_id = OLD.id
    AND a.status = 'Completed'
    AND d.status = 'Delivered';

    IF OLD.status = 'Fulfilled' THEN
        IF NEW.status IS DISTINCT FROM OLD.status
        OR NEW.quantity IS DISTINCT FROM OLD.quantity
        OR NEW.resource IS DISTINCT FROM OLD.resource THEN
            RAISE EXCEPTION
                'Fulfilled requests cannot be reopened or resized.';
        END IF;
    END IF;

    IF v_allocated > 0 THEN

        IF NEW.resource IS DISTINCT FROM OLD.resource THEN
            RAISE EXCEPTION
                'Cannot change resource after allocation.';
        END IF;

        IF NEW.quantity < v_allocated THEN
            RAISE EXCEPTION
                'Request quantity cannot be below allocated quantity.';
        END IF;

        IF NEW.status NOT IN ('Approved', 'Fulfilled') THEN
            RAISE EXCEPTION
                'Cannot change request status while allocations exist.';
        END IF;

    END IF;

    IF NEW.status = 'Fulfilled'
    AND v_delivered < NEW.quantity THEN
        RAISE EXCEPTION
            'Request cannot be fulfilled before complete delivery.';
    END IF;

    RETURN NEW;
END;
$$;


-- 2. Automatically create a delivery record
-- whenever a new allocation is created.

CREATE FUNCTION winteraid_internal.create_delivery()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
    v_request_created TIMESTAMPTZ;
BEGIN
    SELECT created_at
    INTO v_request_created
    FROM public.shelter_requests
    WHERE id = NEW.request_id;

    INSERT INTO public.deliveries (
        allocation_id,
        status,
        timeline
    )
    VALUES (
        NEW.id,
        'Pending',
        jsonb_build_array(
            jsonb_build_object(
                'stage', 'Request Received',
                'timestamp', v_request_created
            ),
            jsonb_build_object(
                'stage', 'Allocated',
                'timestamp', now()
            )
        )
    );

    RETURN NEW;
END;
$$;

CREATE TRIGGER create_allocation_delivery
AFTER INSERT ON public.allocations
FOR EACH ROW
EXECUTE FUNCTION winteraid_internal.create_delivery();


-- 3. Validate delivery status transitions
-- and maintain the delivery timeline.

CREATE FUNCTION winteraid_internal.process_delivery()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
    v_allocation public.allocations%ROWTYPE;
BEGIN
    IF NEW.id IS DISTINCT FROM OLD.id
    OR NEW.allocation_id IS DISTINCT FROM OLD.allocation_id
    OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
        RAISE EXCEPTION
            'Delivery identity cannot be modified.';
    END IF;

    -- Timeline is controlled by the backend.

    NEW.timeline := OLD.timeline;

    IF NEW.status = OLD.status THEN
        RETURN NEW;
    END IF;

    SELECT *
    INTO v_allocation
    FROM public.allocations
    WHERE id = NEW.allocation_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Allocation not found.';
    END IF;

    IF v_allocation.status = 'Cancelled' THEN
        RAISE EXCEPTION
            'Cancelled allocations cannot be delivered.';
    END IF;

    IF NOT (
        (OLD.status = 'Pending'
         AND NEW.status = 'Dispatched')
        OR
        (OLD.status = 'Dispatched'
         AND NEW.status = 'In Transit')
        OR
        (OLD.status = 'In Transit'
         AND NEW.status = 'Delivered')
    ) THEN
        RAISE EXCEPTION
            'Invalid delivery status transition.';
    END IF;

    IF NEW.status = 'Dispatched'
    AND v_allocation.status <> 'Ready for Dispatch' THEN
        RAISE EXCEPTION
            'Allocation must be ready before dispatch.';
    END IF;

    IF NEW.status IN ('In Transit', 'Delivered')
    AND v_allocation.status <> 'In Transit' THEN
        RAISE EXCEPTION
            'Allocation must be in transit.';
    END IF;

    NEW.timeline := OLD.timeline ||
        jsonb_build_array(
            jsonb_build_object(
                'stage', NEW.status,
                'timestamp', now()
            )
        );

    RETURN NEW;
END;
$$;

CREATE TRIGGER validate_delivery_update
BEFORE UPDATE ON public.deliveries
FOR EACH ROW
EXECUTE FUNCTION winteraid_internal.process_delivery();


-- 4. Synchronize delivery and allocation statuses.

CREATE FUNCTION winteraid_internal.sync_delivery_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
    v_request_id UUID;
    v_requested BIGINT;
    v_delivered BIGINT;
BEGIN
    IF NEW.status = OLD.status THEN
        RETURN NEW;
    END IF;

    IF NEW.status = 'Dispatched' THEN

        UPDATE public.allocations
        SET status = 'In Transit'
        WHERE id = NEW.allocation_id;

    ELSIF NEW.status = 'Delivered' THEN

        UPDATE public.allocations
        SET status = 'Completed'
        WHERE id = NEW.allocation_id
        RETURNING request_id INTO v_request_id;

        SELECT quantity
        INTO v_requested
        FROM public.shelter_requests
        WHERE id = v_request_id
        FOR UPDATE;

        SELECT COALESCE(SUM(a.quantity), 0)
        INTO v_delivered
        FROM public.allocations a
        JOIN public.deliveries d
            ON d.allocation_id = a.id
        WHERE a.request_id = v_request_id
        AND a.status = 'Completed'
        AND d.status = 'Delivered';

        IF v_delivered >= v_requested THEN

            UPDATE public.shelter_requests
            SET status = 'Fulfilled'
            WHERE id = v_request_id;

        END IF;

    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER sync_delivery_allocation
AFTER UPDATE ON public.deliveries
FOR EACH ROW
EXECUTE FUNCTION winteraid_internal.sync_delivery_status();


-- 5. Prevent manual allocation status changes
-- that bypass the delivery workflow.

CREATE FUNCTION winteraid_internal.guard_delivery_allocation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
    v_delivery_status TEXT;
BEGIN
    IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
        RETURN NEW;
    END IF;

    IF NEW.status IN ('In Transit', 'Completed') THEN

        SELECT status
        INTO v_delivery_status
        FROM public.deliveries
        WHERE allocation_id = NEW.id;

        IF NEW.status = 'In Transit'
        AND v_delivery_status IS DISTINCT FROM 'Dispatched'
        AND v_delivery_status IS DISTINCT FROM 'In Transit' THEN
            RAISE EXCEPTION
                'Dispatch the delivery before starting transit.';
        END IF;

        IF NEW.status = 'Completed'
        AND v_delivery_status IS DISTINCT FROM 'Delivered' THEN
            RAISE EXCEPTION
                'Delivery must be completed first.';
        END IF;

    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER guard_allocation_delivery_status
BEFORE UPDATE ON public.allocations
FOR EACH ROW
EXECUTE FUNCTION
winteraid_internal.guard_delivery_allocation();


-- 6. Protect delivery history.

CREATE FUNCTION winteraid_internal.prevent_delivery_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
    RAISE EXCEPTION
        'Delivery records cannot be deleted.';
END;
$$;

CREATE TRIGGER protect_delivery_history
BEFORE DELETE ON public.deliveries
FOR EACH ROW
EXECUTE FUNCTION winteraid_internal.prevent_delivery_delete();


-- 7. Record delivery activities.

CREATE FUNCTION winteraid_internal.log_delivery()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
    v_shelter TEXT;
    v_description TEXT;
BEGIN
    SELECT r.shelter
    INTO v_shelter
    FROM public.allocations a
    JOIN public.shelter_requests r
        ON r.id = a.request_id
    WHERE a.id = NEW.allocation_id;

    IF TG_OP = 'INSERT' THEN

        v_description := format(
            'Delivery created for %s.',
            v_shelter
        );

    ELSIF NEW.status IS DISTINCT FROM OLD.status THEN

        v_description := format(
            'Delivery for %s changed from %s to %s.',
            v_shelter,
            OLD.status,
            NEW.status
        );

    ELSE

        RETURN NEW;

    END IF;

    INSERT INTO public.activity_logs (
        description,
        activity_type
    )
    VALUES (
        v_description,
        'deliveries'
    );

    RETURN NEW;
END;
$$;

CREATE TRIGGER log_delivery_activity
AFTER INSERT OR UPDATE ON public.deliveries
FOR EACH ROW
EXECUTE FUNCTION winteraid_internal.log_delivery();


-- 8. Restrict internal function access.

REVOKE EXECUTE ON ALL FUNCTIONS
IN SCHEMA winteraid_internal
FROM PUBLIC, anon, authenticated;
