-- FlowSync Platform — Business Core Migration (Services, Professionals, Customers, Bookings)
-- Requires: 20261204000100_flowsync_foundation.sql

CREATE TABLE public.services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL
        REFERENCES public.organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
    category TEXT NOT NULL DEFAULT 'Geral',
    description TEXT,
    duration_minutes INTEGER NOT NULL DEFAULT 40
        CHECK (duration_minutes BETWEEN 10 AND 480),
    price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
    currency TEXT NOT NULL DEFAULT 'BRL',
    requires_deposit BOOLEAN NOT NULL DEFAULT false,
    deposit_cents INTEGER CHECK (deposit_cents IS NULL OR deposit_cents >= 0),
    nbs_code TEXT,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX services_org_active_idx
    ON public.services (organization_id, active);

CREATE TRIGGER services_set_updated_at
    BEFORE UPDATE ON public.services
    FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TABLE public.professionals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL
        REFERENCES public.organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
    specialty TEXT NOT NULL DEFAULT 'Especialista',
    credential TEXT,
    avatar_color TEXT NOT NULL DEFAULT '#3157D5'
        CHECK (avatar_color ~ '^#[0-9A-Fa-f]{6}$'),
    work_start_hour SMALLINT NOT NULL DEFAULT 8 CHECK (work_start_hour BETWEEN 5 AND 22),
    work_end_hour SMALLINT NOT NULL DEFAULT 19 CHECK (work_end_hour > work_start_hour AND work_end_hour <= 23),
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX professionals_org_active_idx
    ON public.professionals (organization_id, active);

CREATE TRIGGER professionals_set_updated_at
    BEFORE UPDATE ON public.professionals
    FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TABLE public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL
        REFERENCES public.organizations(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
    phone TEXT NOT NULL,
    email TEXT,
    document TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX customers_org_phone_idx
    ON public.customers (organization_id, phone);

CREATE TRIGGER customers_set_updated_at
    BEFORE UPDATE ON public.customers
    FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TABLE public.bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL
        REFERENCES public.organizations(id) ON DELETE RESTRICT,
    service_id UUID NOT NULL
        REFERENCES public.services(id) ON DELETE RESTRICT,
    professional_id UUID NOT NULL
        REFERENCES public.professionals(id) ON DELETE RESTRICT,
    customer_id UUID NOT NULL
        REFERENCES public.customers(id) ON DELETE RESTRICT,
    booking_date DATE NOT NULL,
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
    status TEXT NOT NULL DEFAULT 'confirmed'
        CHECK (status IN (
            'pending', 'awaiting_confirmation', 'confirmed',
            'completed', 'cancelled', 'no_show'
        )),
    source TEXT NOT NULL DEFAULT 'pwa'
        CHECK (source IN ('pwa', 'admin', 'agent', 'whatsapp')),
    payment_method TEXT NOT NULL DEFAULT 'pay_on_site'
        CHECK (payment_method IN ('pay_on_site', 'pix_psp', 'card_psp')),
    attendance_mode TEXT NOT NULL DEFAULT 'presencial'
        CHECK (attendance_mode IN ('presencial', 'online', 'domicilio')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (ends_at > starts_at)
);

CREATE INDEX bookings_org_date_pro_idx
    ON public.bookings (organization_id, booking_date, professional_id, starts_at)
    WHERE status IN ('pending', 'awaiting_confirmation', 'confirmed');

CREATE TRIGGER bookings_set_updated_at
    BEFORE UPDATE ON public.bookings
    FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- Row-Level Security (ENABLE + FORCE)
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.professionals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.services FORCE ROW LEVEL SECURITY;
ALTER TABLE public.professionals FORCE ROW LEVEL SECURITY;
ALTER TABLE public.customers FORCE ROW LEVEL SECURITY;
ALTER TABLE public.bookings FORCE ROW LEVEL SECURITY;

-- Services policies
CREATE POLICY services_select_member
    ON public.services FOR SELECT TO authenticated
    USING (private.is_org_member(organization_id));

CREATE POLICY services_write_manager
    ON public.services FOR ALL TO authenticated
    USING (private.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager']))
    WITH CHECK (private.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager']));

-- Professionals policies
CREATE POLICY professionals_select_member
    ON public.professionals FOR SELECT TO authenticated
    USING (private.is_org_member(organization_id));

CREATE POLICY professionals_write_manager
    ON public.professionals FOR ALL TO authenticated
    USING (private.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager']))
    WITH CHECK (private.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager']));

-- Customers policies
CREATE POLICY customers_member_access
    ON public.customers FOR ALL TO authenticated
    USING (private.is_org_member(organization_id))
    WITH CHECK (private.is_org_member(organization_id));

-- Bookings policies
CREATE POLICY bookings_member_access
    ON public.bookings FOR ALL TO authenticated
    USING (private.is_org_member(organization_id))
    WITH CHECK (private.is_org_member(organization_id));

-- Explicit Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.services TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.professionals TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.customers TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.bookings TO authenticated;
