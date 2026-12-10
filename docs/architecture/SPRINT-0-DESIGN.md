# Sprint 0 — Desenho Arquitetural Validado & Decision Log

**Data:** 04 de dezembro de 2026  
**Status:** Aprovado e em execução  
**Base:** [STF-001](./STF-001.md)

---

## 1. Resumo do Entendimento (Understanding Summary)

- **O que estamos construindo:** A fundação técnica da **FlowSync Platform** (SaaS multi-tenant, white-label PWA/SSR e *agent-ready*).
- **Problema real validado:** Agentes autônomos recém-lançados no Brasil como o **Meta Muse (`muse.ai`)** já buscam estabelecimentos locais no mapa, mas não conseguem consultar horários nem agendar em pequenos negócios locais por falta de páginas estruturadas, aplicativos PWA ou APIs conectáveis.
- **Para quem é:** Pequenos e médios negócios locais (piloto inicial em salões e barbearias — *BarberFlow*), seus clientes finais e agentes de IA autorizados.
- **Solução adotada (Ponte Dual):**
  1. **Web Agêntica & PWA White-Label:** páginas públicas SSR em Next.js com Schema.org JSON-LD, `/.well-known/flowsync.json`, `llms.txt`, HTML semântico acessível para agentes navegadores (Muse) e PWA instalável com marca do cliente.
  2. **Agent Gateway REST + Adaptador MCP:** operações comerciais transacionais, idempotentes, auditáveis e com aprovação humana para pagamentos.
- **Não-objetivos explícitos da Sprint 0:** Telas completas do BarberFlow, integrações ao vivo com uazapi/n8n/PSPs, microserviços prematuros e bifurcação de código por cliente.

---

## 2. Premissas & Requisitos Não-Funcionais (Assumptions)

- **Escala:** Multi-tenant em banco compartilhado dimensionado para milhares de organizações, validando inicialmente o piloto de 5 estabelecimentos (Sprint 7) sem reescrita estrutural.
- **Performance:** Latência alvo P95 `< 250 ms` em consultas e `< 500 ms` em operações transacionais; PWA leve e responsivo mobile-first.
- **Segurança & LGPD:** Isolamento em 3 camadas (Backend + PostgreSQL `FORCE ROW LEVEL SECURITY` + Agent Gateway por escopo); `service_role` nunca exposta ao navegador; credenciais de agentes armazenadas apenas como hash; auditoria e idempotência obrigatórias; zero armazenamento de dados de cartão e zero pagamento autônomo sem aprovação humana.
- **Confiabilidade:** Meta inicial `>= 99,5%` no piloto, consistência transacional no PostgreSQL e padrão Outbox para eventos assíncronos no n8n.
- **Infraestrutura Disponível:** Supabase Cloud, VPS Contabo, n8n, uazapi e Plus Host.
- **Domínios:** Arquitetura agnóstica de domínio (`PLATFORM_BASE_DOMAIN` + `organization_domains`), permitindo separar a marca da agência (`flowsyncapps.com.br`), um domínio curto opcional para subdomínios e o domínio próprio de cada cliente.

---

## 3. Abordagem Selecionada

**Monorepo Pragmático e Enxuto (YAGNI):**
- `apps/api` (Fastify + TypeScript + OpenAPI + Platform Core & Agent Gateway)
- `apps/web` (Next.js App Router unificado: Storefront PWA/SSR multi-domínio + `/admin`)
- `apps/mcp-server` (adaptador fino MCP sobre a API REST)
- `packages/shared-types`, `packages/tenant-context`, `packages/design-system`
- `infrastructure/supabase` (migration fundadora endurecida + testes de isolamento RLS) e `infrastructure/docker` (Compose + Caddy *On-Demand TLS*)
- `docs/` (STF-001, ADRs 001–016, contratos de API/MCP/Muse, segurança e backlog Sprint 1)

---

## 4. Riscos Mapeados e Mitigações

| Risco | Impacto | Mitigação na Arquitetura |
|---|---|---|
| Descoberta ineficiente pelo Meta Muse | Alto | Páginas públicas SSR + Schema.org JSON-LD + `/.well-known/flowsync.json` + `llms.txt` + orientação de vínculo ao Google Business Profile |
| Vazamento entre tenants (multi-tenant) | Crítico | `FORCE ROW LEVEL SECURITY`, helpers `SECURITY DEFINER` com `search_path = ''`, bloqueio de auto-promoção a `owner` e testes negativos automatizados |
| Acoplamento ao provedor WhatsApp (`uazapi`) | Médio | Interface `MessagingProvider` desacoplada na camada de integração para permitir convivência/migração para WhatsApp Business API oficial |
| Decisão pendente de domínio curto | Baixo | Resolução 100% guiada por `PLATFORM_BASE_DOMAIN` + `organization_domains` + Caddy *On-Demand TLS* |
| Consumo excessivo de RAM na VPS Contabo | Médio | App Next.js único (`apps/web`) servindo storefront + admin inicialmente em vez de 3 servidores Node separados |

---

## 5. Decision Log

| # | Decisão | Alternativas Consideradas | Justificativa |
|---|---|---|---|
| D-01 | **Next.js App Router (SSR + PWA)** | Flutter Web | SEO/JSON-LD imediato para o navegador do Meta Muse, suporte nativo a multi-domínio/PWA e tipagem 100% compartilhada com backend TS |
| D-02 | **Fastify (TypeScript)** | NestJS | Menor boilerplate, alta performance, validação nativa com Zod/JSON Schema e geração direta de OpenAPI 3.1 |
| D-03 | **Monorepo pragmático (3 apps + 3 packages)** | 5 apps + 11 packages vazios | YAGNI rigoroso, menor consumo de RAM na Contabo e manutenção enxuta sem perder extensibilidade |
| D-04 | **Supabase Cloud + endurecimento da Seção 8.1 já na Sprint 0** | Adiar correções de RLS / apenas local | Elimina riscos de escalação de privilégio e alinha a máquina de estados de `agent_operations` desde a primeira migration |
| D-05 | **Ponte Dual para Meta Muse (Web SSR + REST/MCP)** | Apenas REST/MCP | Permite que o Muse encontre e agende em pequenos negócios *hoje* via navegador seguro, mantendo preparo para conectores diretos |
| D-06 | **n8n + uazapi desacoplada** | Acoplar uazapi no Core / usar n8n transacional | Aproveita infraestrutura existente mantendo consistência ACID no Postgres/Fastify |
| D-07 | **PWA White-Label dinâmico por tenant** | App único sem instalação / 1 build por cliente | Entrega experiência de app instalável com marca do estabelecimento sem duplicar código |
| D-08 | **Resolução multi-domínio agnóstica + Caddy On-Demand TLS** | Fixar `flowsyncapps.com.br` | Evita URLs longas e permite ativar domínio próprio do cliente com HTTPS automático |

---

## 6. Critérios de Pronto — Sprint 0

1. Arquitetura aprovada e documentada (`STF-001.md` + `SPRINT-0-DESIGN.md`).
2. Design System e PWA white-label definidos (`packages/design-system` + `apps/web`).
3. Estrutura de monorepo documentada e compilável (`pnpm` + `Turborepo`).
4. Modelo multi-tenant revisado com endurecimento de segurança (`organization_domains`, anti-escalação, RPC transacional).
5. Migration fundadora pronta e validada (com script de verificação e aplicação no Supabase Cloud).
6. Estratégia de RLS coberta por suíte de testes negativos e positivos.
7. Contrato inicial da API definido (OpenAPI + `apps/api`).
8. Contrato do Agent Gateway documentado (`docs/api/agent-gateway-contract.md`).
9. Estratégia MCP e Descoberta Muse definida (`docs/api/mcp-and-muse-discovery.md` + `apps/mcp-server`).
10. Backlog da Sprint 1 priorizado (`docs/sprints/sprint-1-backlog.md`).
