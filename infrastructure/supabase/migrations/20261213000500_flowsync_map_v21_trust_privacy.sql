-- FlowSync Platform v2.1 — Trust, Privacy (LGPD), Anti-Fraud Indications & Reports
-- Addresses simulation findings:
--   1. hide_exact_address (approximate neighborhood radius for home-service pros)
--   2. visit_fee_label & available_this_week (beats Google Maps for local hiring)
--   3. isolate_storefront (one-way funnel for Pro storefronts without leaking to competitors)
--   4. SHA-256 phone_hash anti-fraud on business_indications (1 vote per phone per business)
--   5. business_reports table for fast moderation & legal protection

ALTER TABLE public.business_profiles
    ADD COLUMN IF NOT EXISTS hide_exact_address BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS visit_fee_label TEXT,
    ADD COLUMN IF NOT EXISTS available_this_week BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS isolate_storefront BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.business_indications
    ADD COLUMN IF NOT EXISTS author_phone_hash TEXT,
    ADD COLUMN IF NOT EXISTS ip_hash TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS business_indications_org_phone_unique_idx
    ON public.business_indications (organization_id, author_phone_hash)
    WHERE author_phone_hash IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.business_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL
        REFERENCES public.organizations(id) ON DELETE CASCADE,
    reason TEXT NOT NULL
        CHECK (reason IN ('fake_review', 'scam', 'wrong_info', 'offensive', 'other')),
    details TEXT,
    reporter_contact TEXT,
    status TEXT NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS business_reports_org_created_idx
    ON public.business_reports (organization_id, created_at DESC);

ALTER TABLE public.business_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_reports FORCE ROW LEVEL SECURITY;

-- Reports are managed exclusively by trusted backend/admin role (zero public client reads)
DROP POLICY IF EXISTS business_reports_no_client_access ON public.business_reports;
CREATE POLICY business_reports_no_client_access
    ON public.business_reports FOR ALL TO anon, authenticated
    USING (false)
    WITH CHECK (false);
