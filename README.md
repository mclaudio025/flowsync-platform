# FlowSync Platform

> **Your Business. Connected.**  
> Infraestrutura SaaS multi-tenant, white-label (PWA/SSR) e *agent-ready* para conectar pequenos e médios negócios locais à economia digital e a agentes de IA como o **Meta Muse**, ChatGPT, Gemini e Claude.

---

## Visão Rápida

A **FlowSync Platform** constrói uma **ponte dual** para negócios locais:

1. **Camada Web Agêntica & PWA White-Label (`apps/web`):**
   - Páginas públicas renderizadas no servidor (Next.js SSR) com **Schema.org JSON-LD** (`LocalBusiness`, `HairSalon`, `Service`), `/.well-known/flowsync.json` e `llms.txt` para descoberta imediata por agentes navegadores como o **Meta Muse**.
   - **PWA White-Label instalável** por organização (`manifest.webmanifest` dinâmico com nome, cores e ícones do estabelecimento + Service Worker seguro que nunca armazena respostas autenticadas/privadas em cache).
   - Resolução de tenant 100% agnóstica de domínio via header `Host` (subdomínio curto ou domínio próprio via Caddy *On-Demand TLS*).
2. **Camada Protocolo — Agent Gateway & MCP (`apps/api` + `apps/mcp-server`):**
   - API REST (`/api/v1`) construída em **Fastify + TypeScript** com **OpenAPI 3.1**, envelope padronizado, validação Zod, idempotência, máquina de estados e auditoria.
   - **MCP Server** (`apps/mcp-server`) atuando estritamente como adaptador sobre o Agent Gateway (nunca acessando o banco diretamente).

---

## Estrutura do Monorepo (Sprint 0 — Pragmático/YAGNI)

```text
flowsync/
├── apps/
│   ├── api/                 # Fastify + TypeScript + OpenAPI + Agent Gateway
│   ├── web/                 # Next.js App Router (Storefront PWA/SSR + Admin)
│   └── mcp-server/          # Adaptador MCP sobre a API REST
├── packages/
│   ├── shared-types/        # Schemas Zod, tipos de domínio e envelopes REST
│   ├── tenant-context/      # Resolução segura de tenant por Host e contexto RBAC
│   └── design-system/       # Tokens FlowSync, ThemeProvider white-label e componentes
├── infrastructure/
│   ├── supabase/            # Migration fundadora, seeds e suíte de testes RLS
│   └── docker/              # Docker Compose + Caddyfile (On-Demand TLS na Contabo)
└── docs/
    ├── architecture/        # STF-001 e desenho validado da Sprint 0
    ├── adr/                 # Decisões arquiteturais (ADR-001 a ADR-016)
    ├── api/                 # Contratos REST, Agent Gateway, MCP e Descoberta Muse
    ├── security/            # Isolamento multi-tenant, RLS e LGPD
    └── sprints/             # Backlog priorizado da Sprint 1
```

---

## Quickstart Local

Pré-requisitos: **Node.js 22+ / 24+** e **Corepack** (`pnpm 10+`).

```bash
# 1. Instalar dependências do monorepo
corepack pnpm install

# 2. Copiar variáveis de ambiente
cp .env.example .env

# 3. Validar tipos, build e testes
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build

# 4. Subir os apps em desenvolvimento
corepack pnpm dev
```

Endpoints locais padrão:
- **Web (Storefront PWA/SSR + Admin):** `http://localhost:3000`
- **API REST & OpenAPI Docs:** `http://localhost:4000/docs`
- **Descoberta pública (exemplo):** `http://localhost:3000/.well-known/flowsync.json` e `http://localhost:3000/llms.txt`
- **MCP Server:** `http://localhost:4100`

---

## Infraestrutura Alvo

| Camada | Serviço |
|---|---|
| Banco, Auth & Storage | **Supabase Cloud** (PostgreSQL + `FORCE RLS`) |
| Containers & Proxy Multi-domínio | **VPS Contabo** (Docker + Caddy *On-Demand TLS*) |
| Automações Assíncronas | **n8n** (padrão Outbox/webhooks — nunca transacional) |
| Mensageria WhatsApp | **uazapi** (atrás de interface `MessagingProvider` trocável) |
| DNS & Domínios | **Plus Host** (domínio institucional + domínio curto + CNAME de clientes) |

---

## Documentação Principal

- [Documento Técnico Fundador (STF-001)](./docs/architecture/STF-001.md)
- [Desenho Validado e Decision Log — Sprint 0](./docs/architecture/SPRINT-0-DESIGN.md)
- [Registros de Decisão Arquitetural (ADR-001 a ADR-016)](./docs/adr/ADR-001-to-016.md)
- [Contrato REST & Agent Gateway](./docs/api/agent-gateway-contract.md)
- [Estratégia MCP & Descoberta para Meta Muse](./docs/api/mcp-and-muse-discovery.md)
- [Segurança Multi-Tenant & RLS](./docs/security/multi-tenant-security.md)
- [Backlog Priorizado — Sprint 1](./docs/sprints/sprint-1-backlog.md)
