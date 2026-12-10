import type { PublicStorefrontPayload } from "@flowsync/shared-types";

/**
 * Supabase Cloud HTTP/RPC Bridge (Ready to activate when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set).
 * Uses PostgREST RPC endpoints defined in 20261204000100_flowsync_foundation.sql.
 * NEVER import this module in frontend code.
 */
export class SupabaseRpcClient {
  private readonly supabaseUrl: string;
  private readonly serviceRoleKey: string;

  constructor(supabaseUrl: string, serviceRoleKey: string) {
    this.supabaseUrl = supabaseUrl.replace(/\/$/, "");
    this.serviceRoleKey = serviceRoleKey;
  }

  async getPublicBusinessBySlug(
    slug: string,
  ): Promise<PublicStorefrontPayload | undefined> {
    const res = await fetch(
      `${this.supabaseUrl}/rest/v1/rpc/get_public_business_by_slug`,
      {
        method: "POST",
        headers: {
          apikey: this.serviceRoleKey,
          Authorization: `Bearer ${this.serviceRoleKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ p_slug: slug }),
      },
    );

    if (!res.ok) return undefined;
    const rows = (await res.json()) as Array<
      Omit<PublicStorefrontPayload, "public_status">
    >;
    const row = rows[0];
    if (!row) return undefined;

    return {
      ...row,
      public_status: true,
    };
  }
}
