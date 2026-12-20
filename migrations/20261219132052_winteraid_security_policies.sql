-- winteraid_security_policies

-- =====================================================
-- WinterAid Security Policies
-- Migration 005
-- =====================================================

-- 1. Private authorized staff table

CREATE TABLE winteraid_internal.authorized_staff (
    user_id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE winteraid_internal.authorized_staff
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE winteraid_internal.authorized_staff
FROM PUBLIC, anon, authenticated;


-- 2. Staff authorization helper

CREATE FUNCTION winteraid_internal.is_authorized_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM winteraid_internal.authorized_staff
        WHERE user_id = auth.uid()::TEXT
        AND active = true
    );
$$;

REVOKE ALL ON FUNCTION
winteraid_internal.is_authorized_staff()
FROM PUBLIC, anon, authenticated;

GRANT USAGE ON SCHEMA winteraid_internal
TO authenticated;

GRANT EXECUTE ON FUNCTION
winteraid_internal.is_authorized_staff()
TO authenticated;


-- 3. Remove existing API privileges

REVOKE ALL ON TABLE
    public.donations,
    public.inventory,
    public.shelter_requests,
    public.allocations,
    public.deliveries,
    public.activity_logs
FROM PUBLIC, anon, authenticated;


-- 4. Ensure row level security is enabled

ALTER TABLE public.donations
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.inventory
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.shelter_requests
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.allocations
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.deliveries
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.activity_logs
ENABLE ROW LEVEL SECURITY;


-- 5. Authorized staff read permissions

GRANT SELECT ON TABLE
    public.donations,
    public.inventory,
    public.shelter_requests,
    public.allocations,
    public.deliveries,
    public.activity_logs
TO authenticated;


-- 6. Restricted write permissions

-- Donations: insert only permitted fields

GRANT INSERT (
    resource,
    quantity,
    condition
)
ON public.donations
TO authenticated;


-- Shelter requests: create pending requests

GRANT INSERT (
    shelter,
    resource,
    quantity,
    priority,
    delivery_address,
    notes
)
ON public.shelter_requests
TO authenticated;

GRANT UPDATE (
    shelter,
    resource,
    quantity,
    priority,
    status,
    delivery_address,
    notes
)
ON public.shelter_requests
TO authenticated;


-- Allocations: database controls inventory fields

GRANT INSERT (
    request_id,
    resource,
    quantity,
    allocation_date,
    notes
)
ON public.allocations
TO authenticated;

GRANT UPDATE (
    quantity,
    allocation_date,
    status,
    notes
)
ON public.allocations
TO authenticated;


-- Deliveries: only status may be updated

GRANT UPDATE (status)
ON public.deliveries
TO authenticated;


-- Inventory and activity logs:
-- No direct INSERT, UPDATE or DELETE permissions.


-- 7. Donation policies

CREATE POLICY donations_staff_select
ON public.donations
FOR SELECT
TO authenticated
USING (
    (SELECT winteraid_internal.is_authorized_staff())
);

CREATE POLICY donations_staff_insert
ON public.donations
FOR INSERT
TO authenticated
WITH CHECK (
    (SELECT winteraid_internal.is_authorized_staff())
);


-- 8. Inventory policies

CREATE POLICY inventory_staff_select
ON public.inventory
FOR SELECT
TO authenticated
USING (
    (SELECT winteraid_internal.is_authorized_staff())
);


-- 9. Shelter request policies

CREATE POLICY requests_staff_select
ON public.shelter_requests
FOR SELECT
TO authenticated
USING (
    (SELECT winteraid_internal.is_authorized_staff())
);

CREATE POLICY requests_staff_insert
ON public.shelter_requests
FOR INSERT
TO authenticated
WITH CHECK (
    (SELECT winteraid_internal.is_authorized_staff())
    AND status = 'Pending'
);

CREATE POLICY requests_staff_update
ON public.shelter_requests
FOR UPDATE
TO authenticated
USING (
    (SELECT winteraid_internal.is_authorized_staff())
)
WITH CHECK (
    (SELECT winteraid_internal.is_authorized_staff())
);


-- 10. Allocation policies

CREATE POLICY allocations_staff_select
ON public.allocations
FOR SELECT
TO authenticated
USING (
    (SELECT winteraid_internal.is_authorized_staff())
);

CREATE POLICY allocations_staff_insert
ON public.allocations
FOR INSERT
TO authenticated
WITH CHECK (
    (SELECT winteraid_internal.is_authorized_staff())
    AND status = 'Pending'
);

CREATE POLICY allocations_staff_update
ON public.allocations
FOR UPDATE
TO authenticated
USING (
    (SELECT winteraid_internal.is_authorized_staff())
)
WITH CHECK (
    (SELECT winteraid_internal.is_authorized_staff())
);


-- 11. Delivery policies

CREATE POLICY deliveries_staff_select
ON public.deliveries
FOR SELECT
TO authenticated
USING (
    (SELECT winteraid_internal.is_authorized_staff())
);

CREATE POLICY deliveries_staff_update
ON public.deliveries
FOR UPDATE
TO authenticated
USING (
    (SELECT winteraid_internal.is_authorized_staff())
)
WITH CHECK (
    (SELECT winteraid_internal.is_authorized_staff())
);


-- 12. Activity log policies

CREATE POLICY activity_logs_staff_select
ON public.activity_logs
FOR SELECT
TO authenticated
USING (
    (SELECT winteraid_internal.is_authorized_staff())
);


-- =====================================================
-- End of WinterAid Security Policies
-- =====================================================

