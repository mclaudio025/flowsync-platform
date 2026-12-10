-- ============================================================================
-- FlowSync Platform — Consolidated Supabase Cloud Setup (Sprints 0-2 + Fiscal)
-- Run once in Supabase Dashboard -> SQL Editor
-- ============================================================================

-- FlowSync Platform â€” Founding Multi-Tenant Migration (STF-001 v1.1)
-- Hardened per Section 8.1 & Section 13:
--   - FORCE ROW LEVEL SECURITY on all public tables
--   - organization_domains table for multi-domain & Caddy On-Demand TLS
--   - Full agent_operations state machine alignment
--   - Privilege-escalation protection on organization_members
--   - Atomic onboarding RPC public.create_organization_with_owner
--   - Controlled public storefront discovery RPC public.get_public_business_by_slug

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE SCHEMA IF NOT EXISTS private;

-- Generic updated_at trigger helper
CREATE OR REPLACE FUNCTION private.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

-- 1. Profiles
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER profiles_set_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- 2. Organizations (Tenants)
CREATE TABLE public.organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
    slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])?$'),
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'suspended', 'cancelled')),
    timezone TEXT NOT NULL DEFAULT 'America/Fortaleza',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER organizations_set_updated_at
    BEFORE UPDATE ON public.organizations
    FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- 3. Organization Members (RBAC)
CREATE TABLE public.organization_members (
    organization_id UUID NOT NULL
        REFERENCES public.organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL
        REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'member'
        CHECK (role IN ('owner', 'admin', 'manager', 'member')),
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'invited', 'disabled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (organization_id, user_id)
);

CREATE INDEX organization_members_user_org_idx
    ON public.organization_members (user_id, organization_id)
    WHERE status = 'active';

CREATE TRIGGER organization_members_set_updated_at
    BEFORE UPDATE ON public.organization_members
    FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- 4. Organization Domains (Multi-domain + Custom Domains + On-Demand TLS)
CREATE TABLE public.organization_domains (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL
        REFERENCES public.organizations(id) ON DELETE CASCADE,
    domain TEXT NOT NULL UNIQUE
        CHECK (domain = lower(domain) AND char_length(domain) BETWEEN 4 AND 253),
    is_primary BOOLEAN NOT NULL DEFAULT false,
    verification_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (verification_status IN ('pending', 'verified', 'failed', 'disabled')),
    verification_token TEXT NOT NULL DEFAULT encode(gen_random_bytes(16), 'hex'),
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX organization_domains_org_idx
    ON public.organization_domains (organization_id);

CREATE UNIQUE INDEX organization_domains_one_primary_idx
    ON public.organization_domains (organization_id)
    WHERE is_primary = true;

CREATE TRIGGER organization_domains_set_updated_at
    BEFORE UPDATE ON public.organization_domains
    FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- 5. Business Profiles
CREATE TABLE public.business_profiles (
    organization_id UUID PRIMARY KEY
        REFERENCES public.organizations(id) ON DELETE CASCADE,
    legal_name TEXT,
    display_name TEXT NOT NULL,
    description TEXT,
    business_category TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    address_line TEXT,
    city TEXT,
    state TEXT,
    website_url TEXT,
    logo_url TEXT,
    public_status BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX business_profiles_public_idx
    ON public.business_profiles (organization_id)
    WHERE public_status = true;

CREATE TRIGGER business_profiles_set_updated_at
    BEFORE UPDATE ON public.business_profiles
    FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- 6. Organization Settings (White-Label & PWA)
CREATE TABLE public.organization_settings (
    organization_id UUID PRIMARY KEY
        REFERENCES public.organizations(id) ON DELETE CASCADE,
    brand_primary TEXT NOT NULL DEFAULT '#3157D5'
        CHECK (brand_primary ~ '^#[0-9A-Fa-f]{6}$'),
    brand_secondary TEXT NOT NULL DEFAULT '#15A6A0'
        CHECK (brand_secondary ~ '^#[0-9A-Fa-f]{6}$'),
    custom_domain TEXT UNIQUE,
    pwa_enabled BOOLEAN NOT NULL DEFAULT true,
    settings JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER organization_settings_set_updated_at
    BEFORE UPDATE ON public.organization_settings
    FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- 7. Agent Integrations
CREATE TABLE public.agent_integrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL
        REFERENCES public.organizations(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    display_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'active', 'revoked', 'suspended')),
    scopes TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX agent_integrations_org_idx
    ON public.agent_integrations (organization_id);

CREATE TRIGGER agent_integrations_set_updated_at
    BEFORE UPDATE ON public.agent_integrations
    FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- 8. Agent Credentials (Hashed only, NEVER client-readable)
CREATE TABLE public.agent_credentials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    integration_id UUID NOT NULL
        REFERENCES public.agent_integrations(id) ON DELETE CASCADE,
    credential_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    last_used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX agent_credentials_integration_idx
    ON public.agent_credentials (integration_id);

-- 9. Agent Operations (Aligned with STF-001 Section 13 State Machine)
CREATE TABLE public.agent_operations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL
        REFERENCES public.organizations(id) ON DELETE RESTRICT,
    integration_id UUID REFERENCES public.agent_integrations(id) ON DELETE SET NULL,
    operation_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending', 'validated', 'awaiting_confirmation',
            'processing', 'succeeded', 'rejected',
            'cancelled', 'failed', 'expired'
        )),
    actor_type TEXT NOT NULL
        CHECK (actor_type IN ('user', 'agent', 'system')),
    actor_reference TEXT,
    request_id TEXT,
    idempotency_key TEXT,
    input_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
    result_summary JSONB,
    error_code TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX agent_operations_idempotency_idx
    ON public.agent_operations (organization_id, idempotency_key)
    WHERE idempotency_key IS NOT NULL;

CREATE INDEX agent_operations_org_created_idx
    ON public.agent_operations (organization_id, created_at DESC);

-- 10. Audit Logs
CREATE TABLE public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL
        REFERENCES public.organizations(id) ON DELETE RESTRICT,
    actor_type TEXT NOT NULL
        CHECK (actor_type IN ('user', 'agent', 'system')),
    actor_id TEXT,
    action TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    resource_id TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX audit_logs_org_created_idx
    ON public.audit_logs (organization_id, created_at DESC);

-- ============================================================================
-- Internal Authorization Helpers (SECURITY DEFINER + search_path = '')
-- ============================================================================

CREATE OR REPLACE FUNCTION private.is_org_member(p_organization_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.organization_members m
        WHERE m.organization_id = p_organization_id
          AND m.user_id = (SELECT auth.uid())
          AND m.status = 'active'
    );
$$;

CREATE OR REPLACE FUNCTION private.has_org_role(
    p_organization_id UUID,
    p_roles TEXT[]
)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.organization_members m
        WHERE m.organization_id = p_organization_id
          AND m.user_id = (SELECT auth.uid())
          AND m.status = 'active'
          AND m.role = ANY(p_roles)
    );
$$;

REVOKE ALL ON FUNCTION private.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.is_org_member(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.has_org_role(UUID, TEXT[]) FROM PUBLIC, anon;

GRANT USAGE ON SCHEMA private TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_org_member(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION private.has_org_role(UUID, TEXT[]) TO authenticated;

-- ============================================================================
-- Atomic Onboarding & Controlled Public Discovery RPCs
-- ============================================================================

CREATE OR REPLACE FUNCTION public.create_organization_with_owner(
    p_name TEXT,
    p_slug TEXT,
    p_business_category TEXT,
    p_timezone TEXT DEFAULT 'America/Fortaleza'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID := (SELECT auth.uid());
    v_org_id UUID;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required to create an organization'
            USING ERRCODE = '42501';
    END IF;

    INSERT INTO public.organizations (name, slug, timezone)
    VALUES (trim(p_name), lower(trim(p_slug)), COALESCE(NULLIF(trim(p_timezone), ''), 'America/Fortaleza'))
    RETURNING id INTO v_org_id;

    INSERT INTO public.organization_members (organization_id, user_id, role, status)
    VALUES (v_org_id, v_user_id, 'owner', 'active');

    INSERT INTO public.business_profiles (organization_id, display_name, business_category)
    VALUES (v_org_id, trim(p_name), trim(p_business_category));

    INSERT INTO public.organization_settings (organization_id)
    VALUES (v_org_id);

    INSERT INTO public.audit_logs (
        organization_id, actor_type, actor_id, action, resource_type, resource_id, metadata
    )
    VALUES (
        v_org_id, 'user', v_user_id::text, 'organization.created', 'organization', v_org_id::text,
        jsonb_build_object('slug', lower(trim(p_slug)), 'category', trim(p_business_category))
    );

    RETURN v_org_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_organization_with_owner(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_organization_with_owner(TEXT, TEXT, TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_public_business_by_slug(p_slug TEXT)
RETURNS TABLE (
    organization_id UUID,
    slug TEXT,
    display_name TEXT,
    description TEXT,
    business_category TEXT,
    phone TEXT,
    address_line TEXT,
    city TEXT,
    state TEXT,
    website_url TEXT,
    logo_url TEXT,
    timezone TEXT,
    brand_primary TEXT,
    brand_secondary TEXT,
    pwa_enabled BOOLEAN
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT
        o.id,
        o.slug,
        bp.display_name,
        bp.description,
        bp.business_category,
        bp.phone,
        bp.address_line,
        bp.city,
        bp.state,
        bp.website_url,
        bp.logo_url,
        o.timezone,
        os.brand_primary,
        os.brand_secondary,
        os.pwa_enabled
    FROM public.organizations o
    JOIN public.business_profiles bp ON bp.organization_id = o.id
    JOIN public.organization_settings os ON os.organization_id = o.id
    WHERE o.slug = lower(trim(p_slug))
      AND o.status = 'active'
      AND bp.public_status = true
    LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_public_business_by_slug(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_business_by_slug(TEXT) TO anon, authenticated;

-- ============================================================================
-- Row-Level Security (ENABLE + FORCE on every public table)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_operations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.organizations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members FORCE ROW LEVEL SECURITY;
ALTER TABLE public.organization_domains FORCE ROW LEVEL SECURITY;
ALTER TABLE public.business_profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.organization_settings FORCE ROW LEVEL SECURITY;
ALTER TABLE public.agent_integrations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.agent_credentials FORCE ROW LEVEL SECURITY;
ALTER TABLE public.agent_operations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs FORCE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY profiles_select_own
    ON public.profiles FOR SELECT TO authenticated
    USING (id = (SELECT auth.uid()));

CREATE POLICY profiles_insert_own
    ON public.profiles FOR INSERT TO authenticated
    WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY profiles_update_own
    ON public.profiles FOR UPDATE TO authenticated
    USING (id = (SELECT auth.uid()))
    WITH CHECK (id = (SELECT auth.uid()));

-- Organizations (creation exclusively via create_organization_with_owner RPC)
CREATE POLICY organizations_select_member
    ON public.organizations FOR SELECT TO authenticated
    USING (private.is_org_member(id));

CREATE POLICY organizations_update_admin
    ON public.organizations FOR UPDATE TO authenticated
    USING (private.has_org_role(id, ARRAY['owner', 'admin']))
    WITH CHECK (private.has_org_role(id, ARRAY['owner', 'admin']));

-- Organization Members (with strict anti-escalation: only owner can create/edit owner role)
CREATE POLICY members_select_same_org
    ON public.organization_members FOR SELECT TO authenticated
    USING (private.is_org_member(organization_id));

CREATE POLICY members_insert_admin
    ON public.organization_members FOR INSERT TO authenticated
    WITH CHECK (
        private.has_org_role(organization_id, ARRAY['owner', 'admin'])
        AND (
            role <> 'owner'
            OR private.has_org_role(organization_id, ARRAY['owner'])
        )
    );

CREATE POLICY members_update_admin
    ON public.organization_members FOR UPDATE TO authenticated
    USING (
        private.has_org_role(organization_id, ARRAY['owner', 'admin'])
        AND (
            role <> 'owner'
            OR private.has_org_role(organization_id, ARRAY['owner'])
        )
    )
    WITH CHECK (
        private.has_org_role(organization_id, ARRAY['owner', 'admin'])
        AND (
            role <> 'owner'
            OR private.has_org_role(organization_id, ARRAY['owner'])
        )
    );

-- Organization Domains
CREATE POLICY domains_select_member
    ON public.organization_domains FOR SELECT TO authenticated
    USING (private.is_org_member(organization_id));

CREATE POLICY domains_insert_admin
    ON public.organization_domains FOR INSERT TO authenticated
    WITH CHECK (private.has_org_role(organization_id, ARRAY['owner', 'admin']));

CREATE POLICY domains_update_admin
    ON public.organization_domains FOR UPDATE TO authenticated
    USING (private.has_org_role(organization_id, ARRAY['owner', 'admin']))
    WITH CHECK (private.has_org_role(organization_id, ARRAY['owner', 'admin']));

-- Business Profiles
CREATE POLICY business_profiles_select_member
    ON public.business_profiles FOR SELECT TO authenticated
    USING (private.is_org_member(organization_id));

CREATE POLICY business_profiles_update_admin
    ON public.business_profiles FOR UPDATE TO authenticated
    USING (private.has_org_role(organization_id, ARRAY['owner', 'admin']))
    WITH CHECK (private.has_org_role(organization_id, ARRAY['owner', 'admin']));

-- Organization Settings
CREATE POLICY organization_settings_select_member
    ON public.organization_settings FOR SELECT TO authenticated
    USING (private.is_org_member(organization_id));

CREATE POLICY organization_settings_update_admin
    ON public.organization_settings FOR UPDATE TO authenticated
    USING (private.has_org_role(organization_id, ARRAY['owner', 'admin']))
    WITH CHECK (private.has_org_role(organization_id, ARRAY['owner', 'admin']));

-- Agent Integrations
CREATE POLICY agent_integrations_select_admin
    ON public.agent_integrations FOR SELECT TO authenticated
    USING (private.has_org_role(organization_id, ARRAY['owner', 'admin']));

CREATE POLICY agent_integrations_insert_admin
    ON public.agent_integrations FOR INSERT TO authenticated
    WITH CHECK (private.has_org_role(organization_id, ARRAY['owner', 'admin']));

CREATE POLICY agent_integrations_update_admin
    ON public.agent_integrations FOR UPDATE TO authenticated
    USING (private.has_org_role(organization_id, ARRAY['owner', 'admin']))
    WITH CHECK (private.has_org_role(organization_id, ARRAY['owner', 'admin']));

-- Agent Credentials: ZERO client access
CREATE POLICY agent_credentials_no_client_access
    ON public.agent_credentials FOR ALL TO authenticated, anon
    USING (false)
    WITH CHECK (false);

-- Agent Operations: read-only for members (backend writes via trusted role)
CREATE POLICY agent_operations_select_member
    ON public.agent_operations FOR SELECT TO authenticated
    USING (private.is_org_member(organization_id));

-- Audit Logs: read-only for owner/admin
CREATE POLICY audit_logs_select_admin
    ON public.audit_logs FOR SELECT TO authenticated
    USING (private.has_org_role(organization_id, ARRAY['owner', 'admin']));

-- Explicit Grants (Least Privilege)
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, UPDATE ON public.organizations TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.organization_members TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.organization_domains TO authenticated;
GRANT SELECT, UPDATE ON public.business_profiles TO authenticated;
GRANT SELECT, UPDATE ON public.organization_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.agent_integrations TO authenticated;
GRANT SELECT ON public.agent_operations TO authenticated;
GRANT SELECT ON public.audit_logs TO authenticated;


-- FlowSync Platform â€” Fiscal Core Migration (NFS-e PadrÃ£o Nacional / Reforma TributÃ¡ria 2027)
-- Requires: 20261204000100_flowsync_foundation.sql

CREATE TABLE public.organization_fiscal_profiles (
    organization_id UUID PRIMARY KEY
        REFERENCES public.organizations(id) ON DELETE CASCADE,
    tax_regime TEXT NOT NULL DEFAULT 'mei'
        CHECK (tax_regime IN (
            'mei', 'simples_nacional', 'simples_hibrido',
            'lucro_presumido', 'pf_cnpj_tecnico'
        )),
    cnpj_or_technical_cnpj TEXT,
    municipal_registration TEXT,
    city_ibge_code TEXT DEFAULT '2304400',
    default_cnae TEXT,
    default_nbs_code TEXT,
    reduction_category TEXT NOT NULL DEFAULT 'none'
        CHECK (reduction_category IN ('none', 'health_60', 'regulated_profession_30')),
    provider TEXT NOT NULL DEFAULT 'sandbox_nacional'
        CHECK (provider IN ('sandbox_nacional', 'nuvem_fiscal', 'focus_nfe', 'adn_nacional')),
    auto_issue_on_complete BOOLEAN NOT NULL DEFAULT false,
    certificate_configured BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER organization_fiscal_profiles_set_updated_at
    BEFORE UPDATE ON public.organization_fiscal_profiles
    FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TABLE public.fiscal_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL
        REFERENCES public.organizations(id) ON DELETE RESTRICT,
    booking_id UUID,
    provider TEXT NOT NULL
        CHECK (provider IN ('sandbox_nacional', 'nuvem_fiscal', 'focus_nfe', 'adn_nacional')),
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'queued', 'authorized', 'rejected', 'cancelled')),
    nfse_number TEXT,
    access_key TEXT UNIQUE,
    nbs_code TEXT NOT NULL,
    service_description TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_document TEXT,
    amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
    currency TEXT NOT NULL DEFAULT 'BRL',
    ibs_cbs_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
    pdf_url TEXT,
    xml_url TEXT,
    error_message TEXT,
    issued_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- DB-level idempotency: prevent duplicate active NFS-e for the same booking within a tenant
CREATE UNIQUE INDEX fiscal_invoices_org_booking_active_idx
    ON public.fiscal_invoices (organization_id, booking_id)
    WHERE booking_id IS NOT NULL AND status NOT IN ('cancelled', 'rejected');

CREATE INDEX fiscal_invoices_org_created_idx
    ON public.fiscal_invoices (organization_id, created_at DESC);

CREATE TRIGGER fiscal_invoices_set_updated_at
    BEFORE UPDATE ON public.fiscal_invoices
    FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- Row-Level Security (ENABLE + FORCE)
ALTER TABLE public.organization_fiscal_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fiscal_invoices ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.organization_fiscal_profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.fiscal_invoices FORCE ROW LEVEL SECURITY;

CREATE POLICY fiscal_profiles_select_manager
    ON public.organization_fiscal_profiles FOR SELECT TO authenticated
    USING (private.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager']));

CREATE POLICY fiscal_profiles_upsert_admin
    ON public.organization_fiscal_profiles FOR ALL TO authenticated
    USING (private.has_org_role(organization_id, ARRAY['owner', 'admin']))
    WITH CHECK (private.has_org_role(organization_id, ARRAY['owner', 'admin']));

CREATE POLICY fiscal_invoices_select_manager
    ON public.fiscal_invoices FOR SELECT TO authenticated
    USING (private.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager']));

-- Explicit Grants (writes to fiscal_invoices happen via trusted backend API)
GRANT SELECT, INSERT, UPDATE ON public.organization_fiscal_profiles TO authenticated;
GRANT SELECT ON public.fiscal_invoices TO authenticated;


-- FlowSync Platform â€” Business Core Migration (Services, Professionals, Customers, Bookings)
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

