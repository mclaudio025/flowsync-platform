import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface SupabaseClients {
  url: string;
  anonKey: string;
  admin: SupabaseClient;
  anon: SupabaseClient;
}

function isConfiguredSecret(value: string | undefined): value is string {
  return Boolean(
    value &&
      value.trim().length > 10 &&
      !value.trim().startsWith("your-"),
  );
}

/**
 * Returns configured Supabase Cloud clients (admin service-role + public anon)
 * strictly on the backend. Returns null when Supabase credentials are not set
 * (e.g., local unit tests or demo in-memory mode).
 */
export function createSupabaseClientsFromEnv(): SupabaseClients | null {
  const url = process.env.SUPABASE_URL?.trim();
  const anonKey = process.env.SUPABASE_ANON_KEY?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (
    !url ||
    !url.startsWith("http") ||
    !isConfiguredSecret(anonKey) ||
    !isConfiguredSecret(serviceRoleKey)
  ) {
    return null;
  }

  const admin = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const anon = createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return {
    url,
    anonKey,
    admin,
    anon,
  };
}
