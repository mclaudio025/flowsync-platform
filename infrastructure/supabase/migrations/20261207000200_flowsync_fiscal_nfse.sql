-- FlowSync Platform — Fiscal Core Migration (NFS-e Padrão Nacional / Reforma Tributária 2027)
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
