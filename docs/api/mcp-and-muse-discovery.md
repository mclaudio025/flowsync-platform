# Estratégia MCP & Descoberta para Meta Muse e Agentes de IA

**Objetivo:** Garantir que qualquer pequeno negócio na FlowSync seja encontrado e operável por agentes autônomos por **dois canais complementares**: navegação web estruturada (hoje) e protocolo MCP/REST (integração direta).

---

## 1. Canal 1 — Descoberta & Operação Web (Meta Muse / Agentes Navegadores)

Agentes como o **Meta Muse** operam negócios locais fora de parcerias enterprise usando um navegador completo dentro de uma VM segura. Para maximizar taxa de descoberta e sucesso de agendamento, todo storefront em `apps/web` entrega:

1. **Server-Side Rendering (SSR):** Conteúdo principal (nome, endereço, categoria, horários, lista de serviços com preço e duração) renderizado diretamente no HTML inicial — zero dependência de JS pesado para leitura.
2. **Schema.org JSON-LD (`application/ld+json`):**
   - Tipo conforme vertical (`HairSalon`, `BeautySalon`, `LocalBusiness`, `AutoRepair`, `MedicalClinic`, `Restaurant`).
   - Propriedades obrigatórias: `name`, `description`, `url`, `telephone`, `address`, `geo`, `openingHoursSpecification`, `hasOfferCatalog` (serviços com preço em BRL) e `potentialAction` (`ReserveAction` apontando para a URL pública de agendamento).
3. **Manifesto de Descoberta `/.well-known/flowsync.json`:**
   - Expõe `schema_version`, `organization`, `capabilities`, `api_base_url`, `mcp_endpoint`, `booking_url`, `auth_methods` e `openapi_url`.
4. **Arquivo `/llms.txt`:**
   - Resumo legível em Markdown estruturado com nome do negócio, serviços, preços, horários de atendimento, endereço e instruções claras de como agendar via página web ou API/MCP.
5. **HTML Semântico e Previsível para Formulários:**
   - Rótulos `<label>`, atributos `aria-*`, `data-agent-action` claros, botões explícitos de escolha de serviço/horário e confirmação sem dark patterns.
   - Fluxo de pagamento (quando exigido) gera checkout/Pix explícito compatível com *Human-in-the-Loop Payment Authority* do Muse.

---

## 2. Canal 2 — MCP Server (`apps/mcp-server`)

O servidor MCP é um **adaptador fino** sobre o Agent Gateway REST (`apps/api`). Ele nunca consulta o PostgreSQL diretamente e nunca duplica regras de negócio.

### Ferramentas MCP Padronizadas
| Ferramenta | Escopo Exigido | Rota REST Subjacente |
|---|---|---|
| `flowsync.get_business_profile` | `business:read` | `GET /api/v1/agent/business` |
| `flowsync.get_capabilities` | `business:read` | `GET /api/v1/agent/capabilities` |
| `flowsync.list_services` | `catalog:read` | `GET /api/v1/agent/services` |
| `flowsync.get_availability` | `availability:read` | `GET /api/v1/agent/availability` |
| `flowsync.create_booking` | `bookings:write` | `POST /api/v1/agent/bookings` |
| `flowsync.get_operation_status` | `operations:read` | `GET /api/v1/agent/operations/:id` |
| `flowsync.create_order` | `orders:write` | `POST /api/v1/agent/orders` |

### Recursos MCP Públicos (Read-Only)
- `flowsync://business/{slug}/profile` — Dados públicos do estabelecimento (`public_status = true`).
- `flowsync://business/{slug}/catalog` — Serviços e produtos autorizados para publicação.

### Regras de Segurança MCP
- Nenhuma ferramenta administrativa exposta por padrão.
- Toda chamada exige credencial válida propagada ao Agent Gateway (`Authorization: Bearer ...`).
- Validação estrita de entrada via schemas de `packages/shared-types`.
- Rate limiting, idempotência e auditoria aplicados de forma centralizada na `apps/api`.
