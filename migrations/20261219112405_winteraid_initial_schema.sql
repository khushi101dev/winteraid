-- winteraid initial schema


-- =====================================================
-- WinterAid: Initial Database Schema
-- AWS Amplify Gen 3 - Local PostgreSQL
-- =====================================================

-- 1. DONATIONS
CREATE TABLE public.donations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource TEXT NOT NULL CHECK (
        resource IN ('Blankets', 'Jackets', 'Sweaters', 'Winter Kits')
    ),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    condition TEXT NOT NULL CHECK (
        condition IN ('New', 'Good', 'Gently Used')
    ),
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. INVENTORY
CREATE TABLE public.inventory (
    resource TEXT NOT NULL CHECK (
        resource IN ('Blankets', 'Jackets', 'Sweaters', 'Winter Kits')
    ),
    condition TEXT NOT NULL CHECK (
        condition IN ('New', 'Good', 'Gently Used')
    ),
    quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    PRIMARY KEY (resource, condition)
);

-- 3. SHELTER REQUESTS
CREATE TABLE public.shelter_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shelter TEXT NOT NULL CHECK (
        char_length(trim(shelter)) BETWEEN 1 AND 120
    ),
    resource TEXT NOT NULL CHECK (
        resource IN ('Blankets', 'Jackets', 'Sweaters', 'Winter Kits')
    ),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    priority TEXT NOT NULL DEFAULT 'Medium' CHECK (
        priority IN ('Critical', 'High', 'Medium', 'Low')
    ),
    status TEXT NOT NULL DEFAULT 'Pending' CHECK (
        status IN (
            'Pending', 'Under Review', 'Approved',
            'Rejected', 'Fulfilled'
        )
    ),
    delivery_address TEXT NOT NULL CHECK (
        char_length(trim(delivery_address)) BETWEEN 1 AND 240
    ),
    notes TEXT NOT NULL DEFAULT '' CHECK (
        char_length(notes) <= 1000
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. ALLOCATIONS
CREATE TABLE public.allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES
        public.shelter_requests(id) ON DELETE RESTRICT,
    resource TEXT NOT NULL CHECK (
        resource IN ('Blankets', 'Jackets', 'Sweaters', 'Winter Kits')
    ),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    allocation_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status TEXT NOT NULL DEFAULT 'Pending' CHECK (
        status IN (
            'Pending', 'Ready for Dispatch',
            'In Transit', 'Completed', 'Cancelled'
        )
    ),
    notes TEXT NOT NULL DEFAULT '' CHECK (
        char_length(notes) <= 1000
    ),
    inventory_tracked BOOLEAN NOT NULL DEFAULT true,
    inventory_deducted BOOLEAN NOT NULL DEFAULT false,
    condition_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(condition_breakdown) = 'object'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. DELIVERIES
CREATE TABLE public.deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    allocation_id UUID NOT NULL UNIQUE REFERENCES
        public.allocations(id) ON DELETE RESTRICT,
    status TEXT NOT NULL DEFAULT 'Pending' CHECK (
        status IN (
            'Pending', 'Dispatched',
            'In Transit', 'Delivered'
        )
    ),
    timeline JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(timeline) = 'array'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. ACTIVITY LOGS
CREATE TABLE public.activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    description TEXT NOT NULL CHECK (
        char_length(trim(description)) > 0
    ),
    activity_type TEXT NOT NULL CHECK (
        activity_type IN (
            'donations', 'inventory', 'requests',
            'allocations', 'deliveries'
        )
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================================================
-- INDEXES
-- =====================================================

CREATE INDEX idx_donations_recorded_at
    ON public.donations(recorded_at DESC);

CREATE INDEX idx_requests_status
    ON public.shelter_requests(status);

CREATE INDEX idx_requests_priority
    ON public.shelter_requests(priority);

CREATE INDEX idx_allocations_request
    ON public.allocations(request_id);

CREATE INDEX idx_allocations_status
    ON public.allocations(status);

CREATE INDEX idx_deliveries_status
    ON public.deliveries(status);

CREATE INDEX idx_activities_created_at
    ON public.activity_logs(created_at DESC);

-- =====================================================
-- INITIALIZE EMPTY INVENTORY
-- =====================================================

INSERT INTO public.inventory (resource, condition, quantity)
SELECT r.resource, c.condition, 0
FROM unnest(
    ARRAY['Blankets', 'Jackets', 'Sweaters', 'Winter Kits']
) AS r(resource)
CROSS JOIN unnest(
    ARRAY['New', 'Good', 'Gently Used']
) AS c(condition);

-- =====================================================
-- SECURITY: ENABLE ROW LEVEL SECURITY
-- Access policies will be configured separately.
-- =====================================================

ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shelter_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
    public.donations,
    public.inventory,
    public.shelter_requests,
    public.allocations,
    public.deliveries,
    public.activity_logs
FROM PUBLIC;
