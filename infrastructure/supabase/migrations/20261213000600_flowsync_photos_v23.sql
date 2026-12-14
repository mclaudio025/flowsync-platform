-- FlowSync Platform v2.3 — Profile & Portfolio Photos (max 3 compressed photos) + Image Rights Audit Timestamp

ALTER TABLE public.business_profiles
    ADD COLUMN IF NOT EXISTS gallery_photos TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS photo_rights_confirmed_at TIMESTAMPTZ;
