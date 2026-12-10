# Contrato de API REST & FlowSync Agent Gateway (`/api/v1`)

**Versão:** 1.0 (Sprint 0)  
**Formato:** JSON (UTF-8)  
**Documentação interativa:** `GET /docs` (OpenAPI 3.1 gerado por `apps/api`)

---

## 1. Envelopes Padronizados

### Resposta de Sucesso
```json
{
  "success": true,
  "data": {
    "operation_id": "550e8400-e29b-41d4-a716-446655440000",
    "status": "confirmed",
    "resource": {
      "type": "booking",
      "id": "660e8400-e29b-41d4-a716-446655440001"
    }
  },
  "meta": {
    "request_id": "req_01J...",
    "api_version": "v1"
  }
}
```

### Resposta de Erro
```json
{
  "success": false,
  "error": {
    "code": "SLOT_UNAVAILABLE",
    "message": "O horário solicitado não está mais disponível."
  },
  "meta": {
    "request_id": "req_01J...",
    "api_version": "v1"
  }
}
```

### Códigos de Erro Oficiais
| Código | HTTP | Significado |
|---|---|---|
| `UNAUTHORIZED` | 401 | Token/credencial ausente, inválido ou expirado |
| `FORBIDDEN` | 403 | Usuário/agente autenticado sem permissão no tenant |
| `INVALID_SCOPE` | 403 | Credencial de agente não possui o escopo exigido |
| `RESOURCE_NOT_FOUND` | 404 | Recurso ou organização inexistente/não pública |
| `SLOT_UNAVAILABLE` | 409 | Horário já reservado ou fora da disponibilidade |
| `IDEMPOTENCY_CONFLICT` | 409 | Mesma `Idempotency-Key` reutilizada com payload divergente |
| `VALIDATION_ERROR` | 422 | Payload ou parâmetros inválidos (detalhes validados via Zod) |
| `OPERATION_REQUIRES_CONFIRMATION` | 202 / 409 | Ação requer confirmação humana ou pagamento de sinal |
| `RATE_LIMITED` | 429 | Limite de requisições excedido |
| `INTERNAL_ERROR` | 500 | Erro interno não esperado (registrado com `request_id`) |

---

## 2. Rotas da API v1

### Infraestrutura & Saúde
- `GET /health` — Healthcheck do serviço (`status`, `version`, `timestamp`)
- `GET /api/v1/internal/domains/verify?domain={host}` — Endpoint interno para validação do Caddy *On-Demand TLS*

### Endpoints Públicos (Storefront / Descoberta Web / Muse)
- `GET /api/v1/public/businesses/:slug` — Perfil público + white-label + capacidades (somente quando `public_status = true`)
- `GET /api/v1/public/businesses/:slug/services` — Catálogo público de serviços
- `GET /api/v1/public/businesses/:slug/products` — Catálogo público de produtos
- `GET /api/v1/public/businesses/:slug/availability` — Janelas de horários disponíveis

### Endpoints Autenticados (Admin / App do Cliente — Supabase JWT)
- `GET /api/v1/organizations` / `POST /api/v1/organizations`
- `GET /api/v1/organizations/:id` / `PATCH /api/v1/organizations/:id`
- `GET /api/v1/services` / `POST /api/v1/services` / `PATCH /api/v1/services/:id`
- `GET /api/v1/bookings` / `POST /api/v1/bookings` / `GET /api/v1/bookings/:id` / `POST /api/v1/bookings/:id/cancel`
- `GET /api/v1/orders` / `POST /api/v1/orders` / `GET /api/v1/orders/:id`

### Endpoints do Agent Gateway (`Authorization: Bearer fs_agt_...`)
- `GET /api/v1/agent/capabilities` (escopo: `business:read`)
- `GET /api/v1/agent/business` (escopo: `business:read`)
- `GET /api/v1/agent/services` (escopo: `catalog:read`)
- `GET /api/v1/agent/availability` (escopo: `availability:read`)
- `POST /api/v1/agent/bookings` (escopo: `bookings:write`, header obrigatório `Idempotency-Key`)
- `POST /api/v1/agent/orders` (escopo: `orders:write`, header obrigatório `Idempotency-Key`)
- `GET /api/v1/agent/operations/:id` (escopo: `operations:read`)

---

## 3. Máquina de Estados de `agent_operations`

```text
pending -> validated -> awaiting_confirmation -> processing -> succeeded
```
Estados terminais alternativos: `rejected`, `cancelled`, `failed`, `expired`.

### Regras de Idempotência
1. Toda mutação via Agent Gateway exige o header `Idempotency-Key` (16–128 chars).
2. A chave é única por `(organization_id, idempotency_key)` no PostgreSQL.
3. Reenvios com o mesmo payload devolvem o resultado original sem duplicar reservas ou pedidos; payload diferente retorna `IDEMPOTENCY_CONFLICT`.

### Regras de Pagamento Assistido por Agente (Human-in-the-Loop)
- Se o serviço exigir sinal/pagamento antecipado, `POST /api/v1/agent/bookings` cria uma pré-reserva temporária com estado `awaiting_confirmation` e retorna um objeto `payment_handoff` contendo `checkout_url`, `pix_copy_paste` (quando aplicável) e `expires_at`.
- O agente entrega esse link/Pix ao cliente final para aprovação e pagamento no PSP.
- O webhook assinado do PSP confirma a transação no backend e transiciona a operação para `succeeded` + dispara notificação via Outbox → n8n → `uazapi`.
- Nenhum agente executa débito financeiro autônomo sem autorização explícita do cliente/estabelecimento.
