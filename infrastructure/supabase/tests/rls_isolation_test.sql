-- FlowSync Platform — Multi-Tenant RLS Isolation & Anti-Escalation Test Suite
-- Safe to run against Supabase Cloud dev/staging: executes inside BEGIN ... ROLLBACK
-- so ZERO test rows persist after verification.

BEGIN;

DO $$
DECLARE
    v_owner_a UUID := '10000000-0000-4000-8000-000000000001';
    v_admin_a UUID := '10000000-0000-4000-8000-000000000002';
    v_member_a UUID := '10000000-0000-4000-8000-000000000003';
    v_owner_b UUID := '20000000-0000-4000-8000-000000000001';
    v_org_a UUID;
    v_org_b UUID;
    v_int_b UUID;
    v_count INT;
    v_failed BOOLEAN;
BEGIN
    -- Seed 4 synthetic auth.users rows inside rolled-back transaction
    INSERT INTO auth.users (id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    VALUES
        (v_owner_a, 'authenticated', 'authenticated', 'owner-a@test.flowsync.local', '{}'::jsonb, '{}'::jsonb, now(), now()),
        (v_admin_a, 'authenticated', 'authenticated', 'admin-a@test.flowsync.local', '{}'::jsonb, '{}'::jsonb, now(), now()),
        (v_member_a, 'authenticated', 'authenticated', 'member-a@test.flowsync.local', '{}'::jsonb, '{}'::jsonb, now(), now()),
        (v_owner_b, 'authenticated', 'authenticated', 'owner-b@test.flowsync.local', '{}'::jsonb, '{}'::jsonb, now(), now());

    -- 1. Test atomic onboarding RPC as Owner A
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_owner_a::text, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;

    v_org_a := public.create_organization_with_owner('Barbearia Alpha', 'barbearia-alpha-rls', 'HairSalon', 'America/Fortaleza');
    IF v_org_a IS NULL THEN
        RAISE EXCEPTION 'FAIL: create_organization_with_owner returned NULL for Org A';
    END IF;

    -- Add Admin A and Member A
    INSERT INTO public.organization_members (organization_id, user_id, role, status)
    VALUES
        (v_org_a, v_admin_a, 'admin', 'active'),
        (v_org_a, v_member_a, 'member', 'active');

    -- 2. Create Org B as Owner B
    RESET ROLE;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_owner_b::text, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;

    v_org_b := public.create_organization_with_owner('Salao Beta', 'salao-beta-rls', 'BeautySalon', 'America/Fortaleza');

    INSERT INTO public.agent_integrations (organization_id, provider, display_name, status, scopes)
    VALUES (v_org_b, 'muse', 'Muse Beta', 'active', ARRAY['business:read'])
    RETURNING id INTO v_int_b;

    -- Insert a secret credential as privileged role (backend)
    RESET ROLE;
    INSERT INTO public.agent_credentials (integration_id, credential_hash)
    VALUES (v_int_b, 'sha256_test_hash_beta_only');

    -- 3. NEGATIVE TEST: Owner A MUST NOT see Org B data
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_owner_a::text, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;

    SELECT count(*) INTO v_count FROM public.organizations WHERE id = v_org_b;
    IF v_count <> 0 THEN
        RAISE EXCEPTION 'FAIL: Cross-tenant leak on organizations (Owner A saw Org B)';
    END IF;

    SELECT count(*) INTO v_count FROM public.business_profiles WHERE organization_id = v_org_b;
    IF v_count <> 0 THEN
        RAISE EXCEPTION 'FAIL: Cross-tenant leak on business_profiles';
    END IF;

    SELECT count(*) INTO v_count FROM public.audit_logs WHERE organization_id = v_org_b;
    IF v_count <> 0 THEN
        RAISE EXCEPTION 'FAIL: Cross-tenant leak on audit_logs';
    END IF;

    -- 4. NEGATIVE TEST: Owner B MUST NOT read agent_credentials directly
    RESET ROLE;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_owner_b::text, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;

    SELECT count(*) INTO v_count FROM public.agent_credentials;
    IF v_count <> 0 THEN
        RAISE EXCEPTION 'FAIL: agent_credentials was readable by authenticated client';
    END IF;

    -- 5. NEGATIVE TEST: Admin A MUST NOT promote self or others to owner
    RESET ROLE;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin_a::text, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;

    v_failed := false;
    BEGIN
        UPDATE public.organization_members
        SET role = 'owner'
        WHERE organization_id = v_org_a AND user_id = v_admin_a;
    EXCEPTION WHEN insufficient_privilege THEN
        v_failed := true;
    END;

    IF NOT v_failed THEN
        RAISE EXCEPTION 'FAIL: Privilege escalation! Admin A promoted self to owner';
    END IF;

    -- 6. NEGATIVE TEST: Member A MUST NOT read audit_logs or update organization_settings
    RESET ROLE;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_member_a::text, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;

    SELECT count(*) INTO v_count FROM public.audit_logs WHERE organization_id = v_org_a;
    IF v_count <> 0 THEN
        RAISE EXCEPTION 'FAIL: Regular member read audit_logs';
    END IF;

    UPDATE public.organization_settings
    SET brand_primary = '#000000'
    WHERE organization_id = v_org_a;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count <> 0 THEN
        RAISE EXCEPTION 'FAIL: Regular member updated organization_settings';
    END IF;

    RAISE NOTICE 'ALL FLOWSYNC MULTI-TENANT RLS TESTS PASSED!';
END $$;

ROLLBACK;
