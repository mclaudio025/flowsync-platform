import {
  AgentBookingRequestSchema,
  type AgentBookingRequest,
  type AgentScope,
} from "@flowsync/shared-types";

export interface McpToolDefinition {
  name: string;
  description: string;
  requiredScope: AgentScope;
  method: "GET" | "POST";
  endpointPath: string;
  requiresIdempotencyKey: boolean;
}

/**
 * Official MCP tool catalog exposed by FlowSync (ADR-006).
 * Strictly an adapter over the REST Agent Gateway — zero direct database access.
 */
export const FLOWSYNC_MCP_TOOLS: readonly McpToolDefinition[] = [
  {
    name: "flowsync.get_capabilities",
    description:
      "Retorna as capacidades autorizadas e escopos ativos do estabelecimento.",
    requiredScope: "business:read",
    method: "GET",
    endpointPath: "/api/v1/agent/capabilities",
    requiresIdempotencyKey: false,
  },
  {
    name: "flowsync.list_services",
    description:
      "Lista serviços públicos, preços e exigência de sinal do estabelecimento.",
    requiredScope: "catalog:read",
    method: "GET",
    endpointPath: "/api/v1/agent/services",
    requiresIdempotencyKey: false,
  },
  {
    name: "flowsync.create_booking",
    description:
      "Cria uma solicitação de agendamento idempotente. Se houver sinal/pagamento, retorna link/Pix para aprovação humana.",
    requiredScope: "bookings:write",
    method: "POST",
    endpointPath: "/api/v1/agent/bookings",
    requiresIdempotencyKey: true,
  },
];

export interface AgentGatewayClientOptions {
  apiBaseUrl: string;
  agentToken: string;
  fetchImpl?: typeof fetch;
}

export class AgentGatewayAdapter {
  private readonly apiBaseUrl: string;
  private readonly agentToken: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: AgentGatewayClientOptions) {
    this.apiBaseUrl = options.apiBaseUrl.replace(/\/$/, "");
    this.agentToken = options.agentToken;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async getCapabilities() {
    return this.request("GET", "/api/v1/agent/capabilities");
  }

  async listServices() {
    return this.request("GET", "/api/v1/agent/services");
  }

  async createBooking(
    input: AgentBookingRequest,
    idempotencyKey: string,
  ) {
    const validated = AgentBookingRequestSchema.parse(input);
    return this.request("POST", "/api/v1/agent/bookings", {
      body: validated,
      idempotencyKey,
    });
  }

  private async request(
    method: "GET" | "POST",
    path: string,
    opts?: { body?: unknown; idempotencyKey?: string },
  ) {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.agentToken}`,
      Accept: "application/json",
    };
    if (opts?.body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    if (opts?.idempotencyKey) {
      headers["Idempotency-Key"] = opts.idempotencyKey;
    }

    const res = await this.fetchImpl(`${this.apiBaseUrl}${path}`, {
      method,
      headers,
      body: opts?.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    return {
      status: res.status,
      body: await res.json(),
    };
  }
}
