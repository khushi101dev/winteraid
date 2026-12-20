-- winteraid allocation logic

-- =====================================================
-- WinterAid: Allocation and Stock Management
-- =====================================================

-- 1. Deduct available inventory

CREATE FUNCTION winteraid_internal.deduct_stock(
    p_resource TEXT,
    p_quantity INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
DECLARE
    v_condition TEXT;
    v_available INTEGER;
    v_deduct INTEGER;
    v_remaining INTEGER := p_quantity;
    v_breakdown JSONB := '{}'::jsonb;
BEGIN
    IF p_quantity IS NULL OR p_quantity <= 0 THEN
        RAISE EXCEPTION 'Quantity must be positive.';
    END IF;

    -- Lock inventory rows to prevent concurrent
    -- allocations from using the same stock.

    PERFORM 1
    FROM public.inventory
    WHERE resource = p_resource
    ORDER BY condition
    FOR UPDATE;

    IF (
        SELECT COALESCE(SUM(quantity), 0)
        FROM public.inventory
        WHERE resource = p_resource
    ) < p_quantity THEN
        RAISE EXCEPTION
            'Insufficient inventory for %.', p_resource;
    END IF;

    FOREACH v_condition IN ARRAY
        ARRAY['New', 'Good', 'Gently Used']
    LOOP
        SELECT quantity INTO v_available
        FROM public.inventory
        WHERE resource = p_resource
        AND condition = v_condition;

        v_deduct := LEAST(
            COALESCE(v_available, 0),
            v_remaining
        );

        IF v_deduct > 0 THEN
            UPDATE public.inventory
            SET quantity = quantity - v_deduct
            WHERE resource = p_resource
            AND condition = v_condition;
        END IF;

        v_breakdown := v_breakdown ||
            jsonb_build_object(v_condition, v_deduct);

        v_remaining := v_remaining - v_deduct;
    END LOOP;

    IF v_remaining <> 0 THEN
        RAISE EXCEPTION 'Inventory deduction failed.';
    END IF;

    RETURN v_breakdown;
END;
$$;


-- 2. Restore inventory after cancellation

CREATE FUNCTION winteraid_internal.restore_stock(
    p_resource TEXT,
    p_breakdown JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
DECLARE
    v_condition TEXT;
    v_quantity INTEGER;
BEGIN
    PERFORM 1
    FROM public.inventory
    WHERE resource = p_resource
    ORDER BY condition
    FOR UPDATE;

    FOREACH v_condition IN ARRAY
        ARRAY['New', 'Good', 'Gently Used']
    LOOP
        v_quantity := COALESCE(
            (p_breakdown ->> v_condition)::INTEGER,
            0
        );

        IF v_quantity < 0 THEN
            RAISE EXCEPTION 'Invalid stock breakdown.';
        END IF;

        IF v_quantity > 0 THEN
            UPDATE public.inventory
            SET quantity = quantity + v_quantity
            WHERE resource = p_resource
            AND condition = v_condition;

            IF NOT FOUND THEN
                RAISE EXCEPTION 'Inventory record missing.';
            END IF;
        END IF;
    END LOOP;
END;
$$;


-- 3. Process allocation creation and updates

CREATE FUNCTION winteraid_internal.process_allocation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
    v_request public.shelter_requests%ROWTYPE;
    v_allocated BIGINT;
BEGIN
    IF NEW.quantity IS NULL OR NEW.quantity <= 0 THEN
        RAISE EXCEPTION 'Quantity must be positive.';
    END IF;

    IF TG_OP = 'INSERT' THEN
        IF NEW.status <> 'Pending' THEN
            RAISE EXCEPTION
                'New allocations must start as Pending.';
        END IF;
    END IF;

    IF TG_OP = 'UPDATE' THEN

        IF OLD.status = 'Completed' THEN
            RAISE EXCEPTION
                'Completed allocations cannot be modified.';
        END IF;

        IF NEW.id IS DISTINCT FROM OLD.id
        OR NEW.request_id IS DISTINCT FROM OLD.request_id
        OR NEW.resource IS DISTINCT FROM OLD.resource THEN
            RAISE EXCEPTION
                'Allocation identity, request and resource cannot be changed.';
        END IF;

        -- Prevent unsafe changes after dispatch.

        IF OLD.status = 'In Transit' THEN
            IF NEW.quantity IS DISTINCT FROM OLD.quantity
            OR NEW.status NOT IN ('In Transit', 'Completed') THEN
                RAISE EXCEPTION
                    'In-transit allocations cannot be cancelled or resized.';
            END IF;
        END IF;

        -- Enforce valid status transitions.

        IF NEW.status IS DISTINCT FROM OLD.status THEN
            IF NOT (
                (OLD.status = 'Pending'
                 AND NEW.status IN (
                    'Ready for Dispatch', 'Cancelled'
                 ))
                OR
                (OLD.status = 'Ready for Dispatch'
                 AND NEW.status IN (
                    'Pending', 'In Transit', 'Cancelled'
                 ))
                OR
                (OLD.status = 'In Transit'
                 AND NEW.status = 'Completed')
                OR
                (OLD.status = 'Cancelled'
                 AND NEW.status = 'Pending')
            ) THEN
                RAISE EXCEPTION
                    'Invalid allocation status transition.';
            END IF;
        END IF;

    END IF;

    -- Lock the linked shelter request.

    SELECT * INTO v_request
    FROM public.shelter_requests
    WHERE id = NEW.request_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Shelter request not found.';
    END IF;

    IF NEW.resource IS DISTINCT FROM v_request.resource THEN
        RAISE EXCEPTION
            'Allocation resource must match the shelter request.';
    END IF;

    -- Validate approved requests and allocation limits.

    IF NEW.status <> 'Cancelled' THEN

        IF v_request.status <> 'Approved' THEN
            RAISE EXCEPTION
                'Only approved shelter requests can be allocated.';
        END IF;

        SELECT COALESCE(SUM(quantity), 0)
        INTO v_allocated
        FROM public.allocations
        WHERE request_id = NEW.request_id
        AND status <> 'Cancelled'
        AND id <> NEW.id;

        IF v_allocated + NEW.quantity > v_request.quantity THEN
            RAISE EXCEPTION
                'Allocation exceeds requested quantity.';
        END IF;

    END IF;

    NEW.inventory_tracked := true;

    -- Preserve existing stock deduction when only
    -- status, date or notes have changed.

    IF TG_OP = 'UPDATE' THEN

        IF OLD.inventory_deducted
        AND NEW.status <> 'Cancelled'
        AND NEW.quantity = OLD.quantity THEN

            NEW.inventory_deducted := true;
            NEW.condition_breakdown := OLD.condition_breakdown;

            RETURN NEW;

        END IF;

        -- Restore old stock before resizing or cancelling.

        IF OLD.inventory_deducted THEN
            PERFORM winteraid_internal.restore_stock(
                OLD.resource,
                OLD.condition_breakdown
            );
        END IF;

    END IF;

    -- Cancelled allocations do not reserve stock.

    IF NEW.status = 'Cancelled' THEN

        NEW.inventory_deducted := false;
        NEW.condition_breakdown := '{}'::jsonb;

    ELSE

        NEW.condition_breakdown :=
            winteraid_internal.deduct_stock(
                NEW.resource,
                NEW.quantity
            );

        NEW.inventory_deducted := true;

    END IF;

    RETURN NEW;
END;
$$;


CREATE TRIGGER allocation_stock_management
BEFORE INSERT OR UPDATE ON public.allocations
FOR EACH ROW
EXECUTE FUNCTION winteraid_internal.process_allocation();


-- 4. Protect allocation history

CREATE FUNCTION winteraid_internal.prevent_allocation_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
    RAISE EXCEPTION
        'Allocations cannot be deleted. Cancel eligible allocations instead.';
END;
$$;

CREATE TRIGGER protect_allocation_history
BEFORE DELETE ON public.allocations
FOR EACH ROW
EXECUTE FUNCTION winteraid_internal.prevent_allocation_delete();


-- 5. Protect shelter requests with active allocations

CREATE FUNCTION winteraid_internal.protect_allocated_request()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
    v_allocated BIGINT;
BEGIN
    SELECT COALESCE(SUM(quantity), 0)
    INTO v_allocated
    FROM public.allocations
    WHERE request_id = OLD.id
    AND status <> 'Cancelled';

    IF v_allocated > 0 THEN

        IF NEW.resource IS DISTINCT FROM OLD.resource THEN
            RAISE EXCEPTION
                'Cannot change resource after allocation.';
        END IF;

        IF NEW.quantity < v_allocated THEN
            RAISE EXCEPTION
                'Request quantity cannot be below allocated quantity.';
        END IF;

        IF NEW.status IS DISTINCT FROM OLD.status
        AND NEW.status <> 'Approved' THEN
            RAISE EXCEPTION
                'Cannot change request status while allocations exist.';
        END IF;

    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER protect_shelter_request
BEFORE UPDATE ON public.shelter_requests
FOR EACH ROW
EXECUTE FUNCTION winteraid_internal.protect_allocated_request();


-- 6. Automatic allocation activity logs

CREATE FUNCTION winteraid_internal.log_allocation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
    v_description TEXT;
    v_shelter TEXT;
BEGIN
    SELECT shelter INTO v_shelter
    FROM public.shelter_requests
    WHERE id = NEW.request_id;

    IF TG_OP = 'INSERT' THEN

        v_description := format(
            'Allocated %s %s to %s.',
            NEW.quantity,
            NEW.resource,
            v_shelter
        );

    ELSIF NEW.status IS DISTINCT FROM OLD.status THEN

        v_description := format(
            'Allocation for %s changed from %s to %s.',
            v_shelter,
            OLD.status,
            NEW.status
        );

    ELSE

        v_description := format(
            'Allocation updated: %s %s for %s.',
            NEW.quantity,
            NEW.resource,
            v_shelter
        );

    END IF;

    INSERT INTO public.activity_logs (
        description,
        activity_type
    )
    VALUES (
        v_description,
        'allocations'
    );

    RETURN NEW;
END;
$$;

CREATE TRIGGER log_allocation_activity
AFTER INSERT OR UPDATE ON public.allocations
FOR EACH ROW
EXECUTE FUNCTION winteraid_internal.log_allocation();


-- 7. Restrict internal function access

REVOKE EXECUTE ON ALL FUNCTIONS
IN SCHEMA winteraid_internal
FROM PUBLIC, anon, authenticated;

