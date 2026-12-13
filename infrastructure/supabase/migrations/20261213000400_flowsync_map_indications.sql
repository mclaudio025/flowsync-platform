-- FlowSync Platform — Local Discovery Map, Neighborhoods, Featured Visibility & Neighbor Indications
-- Extends business_profiles with geolocation, neighborhoods, service_mode, featured_tier & social proof counters.

ALTER TABLE public.business_profiles
    ADD COLUMN IF NOT EXISTS neighborhood TEXT,
    ADD COLUMN IF NOT EXISTS service_neighborhoods TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION
        CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
    ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION
        CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
    ADD COLUMN IF NOT EXISTS service_mode TEXT NOT NULL DEFAULT 'both'
        CHECK (service_mode IN ('booking', 'quote', 'both')),
    ADD COLUMN IF NOT EXISTS featured_tier TEXT NOT NULL DEFAULT 'free'
        CHECK (featured_tier IN ('free', 'indicated', 'featured')),
    ADD COLUMN IF NOT EXISTS indications_count INTEGER NOT NULL DEFAULT 0
        CHECK (indications_count >= 0),
    ADD COLUMN IF NOT EXISTS rating_avg NUMERIC(3, 2) NOT NULL DEFAULT 0
        CHECK (rating_avg >= 0 AND rating_avg <= 5),
    ADD COLUMN IF NOT EXISTS reviews_count INTEGER NOT NULL DEFAULT 0
        CHECK (reviews_count >= 0),
    ADD COLUMN IF NOT EXISTS highlight_quote TEXT,
    ADD COLUMN IF NOT EXISTS whatsapp_clicks_count INTEGER NOT NULL DEFAULT 0
        CHECK (whatsapp_clicks_count >= 0);

CREATE INDEX IF NOT EXISTS business_profiles_geo_public_idx
    ON public.business_profiles (featured_tier, indications_count DESC)
    WHERE public_status = true;

CREATE INDEX IF NOT EXISTS business_profiles_city_neighborhood_idx
    ON public.business_profiles (lower(city), lower(neighborhood))
    WHERE public_status = true;

-- Neighbor Indications / Social Proof Reviews
CREATE TABLE IF NOT EXISTS public.business_indications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL
        REFERENCES public.organizations(id) ON DELETE CASCADE,
    author_name TEXT NOT NULL CHECK (char_length(trim(author_name)) >= 2),
    author_neighborhood TEXT,
    rating SMALLINT NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS business_indications_org_created_idx
    ON public.business_indications (organization_id, created_at DESC);

ALTER TABLE public.business_indications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_indications FORCE ROW LEVEL SECURITY;

-- Public can read indications of public businesses; inserts go through the backend service role (or authenticated org members)
DROP POLICY IF EXISTS business_indications_select_public ON public.business_indications;
CREATE POLICY business_indications_select_public
    ON public.business_indications FOR SELECT TO anon, authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.business_profiles bp
            WHERE bp.organization_id = business_indications.organization_id
              AND bp.public_status = true
        )
    );

GRANT SELECT ON public.business_indications TO anon, authenticated;
