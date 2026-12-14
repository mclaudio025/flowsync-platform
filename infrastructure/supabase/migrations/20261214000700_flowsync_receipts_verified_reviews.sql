-- FlowSync Platform v2.4 — Digital Service Receipts & Verified Reviews (Ratings, Tags & Owner Replies)

CREATE TABLE IF NOT EXISTS public.service_receipts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL
        REFERENCES public.organizations(id) ON DELETE CASCADE,
    receipt_code TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL CHECK (char_length(trim(customer_name)) >= 2),
    customer_phone TEXT,
    service_description TEXT NOT NULL CHECK (char_length(trim(service_description)) >= 2),
    amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
    payment_method TEXT NOT NULL DEFAULT 'pix'
        CHECK (payment_method IN ('pix', 'dinheiro', 'cartao_credito', 'cartao_debito', 'transferencia')),
    notes TEXT,
    issued_by_name TEXT NOT NULL,
    issuer_document TEXT,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS service_receipts_org_issued_idx
    ON public.service_receipts (organization_id, issued_at DESC);

ALTER TABLE public.service_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_receipts FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS service_receipts_select_member ON public.service_receipts;
CREATE POLICY service_receipts_select_member
    ON public.service_receipts FOR SELECT TO authenticated
    USING (private.is_org_member(organization_id));

DROP POLICY IF EXISTS service_receipts_insert_member ON public.service_receipts;
CREATE POLICY service_receipts_insert_member
    ON public.service_receipts FOR INSERT TO authenticated
    WITH CHECK (private.is_org_member(organization_id));

GRANT SELECT, INSERT ON public.service_receipts TO authenticated;

-- Upgrade business_indications with praise tags, verified service badge, receipt link & owner reply
ALTER TABLE public.business_indications
    ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS verified_service BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS receipt_id UUID REFERENCES public.service_receipts(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS owner_reply TEXT,
    ADD COLUMN IF NOT EXISTS owner_replied_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS business_indications_receipt_unique_idx
    ON public.business_indications (receipt_id)
    WHERE receipt_id IS NOT NULL;
