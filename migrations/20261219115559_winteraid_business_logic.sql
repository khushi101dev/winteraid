-- winteraid business logic


-- WinterAid Business Logic
-- Part 1: Donation and Inventory Synchronization

CREATE SCHEMA IF NOT EXISTS winteraid_internal;

REVOKE ALL ON SCHEMA winteraid_internal
FROM PUBLIC, anon, authenticated;

-- Automatically update timestamps

CREATE FUNCTION winteraid_internal.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

CREATE TRIGGER inventory_updated_at
BEFORE UPDATE ON public.inventory
FOR EACH ROW
EXECUTE FUNCTION winteraid_internal.set_updated_at();

CREATE TRIGGER requests_updated_at
BEFORE UPDATE ON public.shelter_requests
FOR EACH ROW
EXECUTE FUNCTION winteraid_internal.set_updated_at();

CREATE TRIGGER allocations_updated_at
BEFORE UPDATE ON public.allocations
FOR EACH ROW
EXECUTE FUNCTION winteraid_internal.set_updated_at();

CREATE TRIGGER deliveries_updated_at
BEFORE UPDATE ON public.deliveries
FOR EACH ROW
EXECUTE FUNCTION winteraid_internal.set_updated_at();

-- Automatically update inventory after a donation

CREATE FUNCTION winteraid_internal.process_donation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
    INSERT INTO public.inventory (
        resource,
        condition,
        quantity
    )
    VALUES (
        NEW.resource,
        NEW.condition,
        NEW.quantity
    )
    ON CONFLICT (resource, condition)
    DO UPDATE SET
        quantity = public.inventory.quantity
                   + EXCLUDED.quantity,
        updated_at = now();

    INSERT INTO public.activity_logs (
        description,
        activity_type
    )
    VALUES (
        format(
            'New donation received: %s %s (%s).',
            NEW.quantity,
            NEW.resource,
            NEW.condition
        ),
        'donations'
    );

    RETURN NEW;
END;
$$;

CREATE TRIGGER donation_inventory_sync
AFTER INSERT ON public.donations
FOR EACH ROW
EXECUTE FUNCTION winteraid_internal.process_donation();

-- Protect recorded donation history

CREATE FUNCTION winteraid_internal.prevent_donation_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
    RAISE EXCEPTION
        'Recorded donations cannot be edited or deleted.';
END;
$$;

CREATE TRIGGER protect_donation_history
BEFORE UPDATE OR DELETE ON public.donations
FOR EACH ROW
EXECUTE FUNCTION winteraid_internal.prevent_donation_change();

-- Restrict direct access to internal functions

REVOKE EXECUTE ON ALL FUNCTIONS
IN SCHEMA winteraid_internal
FROM PUBLIC, anon, authenticated;
