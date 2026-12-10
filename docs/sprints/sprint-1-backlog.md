# Backlog Priorizado — Sprint 1 (Platform Core)

**Objetivo da Sprint 1:** Habilitar autenticação real, onboarding completo de estabelecimentos, gestão segura de equipe/papéis, domínios verificados, customização white-label/PWA e auditoria ponta a ponta.

---

## Prioridade P0 (Bloqueantes para Sprints 2 e 3)

1. **Fluxo de Autenticação & Sessão (Supabase Auth + Fastify Middleware)**
   - Login/cadastro de gestores em `apps/web/admin`.
   - Middleware Fastify de validação de JWT Supabase + carregamento real de `TenantContext` via `organization_members`.
2. **Onboarding Transacional de Estabelecimento**
   - `POST /api/v1/organizations` chamando a RPC `public.create_organization_with_owner(...)`.
   - Criação automática de `organizations`, `organization_members (owner)`, `business_profiles`, `organization_settings`, domínio padrão (`slug + PLATFORM_BASE_DOMAIN`) e evento em `audit_logs`.
3. **Gestão de Membros, Convites & Papéis (RBAC)**
   - Endpoints para listar, convidar, alterar papel e desativar membros (`owner`, `admin`, `manager`, `member`).
   - Proteção no backend + RLS contra remoção do último `owner` e contra auto-escalação.
4. **Configurações White-Label & PWA Real**
   - `PATCH /api/v1/organizations/:id/settings` (cores, logo/favicon via Supabase Storage, `pwa_enabled`, dados públicos).
   - `GET /manifest.webmanifest` e `apps/web` consumindo branding real do Supabase pelo `Host` resolvido.

## Prioridade P1 (Alta — Preparação Multi-Domínio & Auditoria)

5. **Gestão e Verificação de Domínios Próprios (`organization_domains`)**
   - Cadastro de domínio customizado no admin, geração de instrução DNS (`CNAME` / `TXT` na Plus Host ou registrador do cliente) e verificação automática.
   - Endpoint interno `/api/v1/internal/domains/verify` conectado ao Caddy *On-Demand TLS* na VPS Contabo.
6. **Painel de Auditoria (`audit_logs`)**
   - Registro automático de todas as mutações administrativas na `apps/api`.
   - Tela de consulta paginada e filtrável no `/admin` (restrita a `owner` e `admin`).
7. **Integração Supabase Cloud no CI**
   - Executar automaticamente a suíte `rls_isolation_test.sql` contra banco de staging em cada PR.

## Critério de Saída da Sprint 1
- Um dono de salão cria conta, cadastra seu estabelecimento, personaliza logo/cor/PWA, convida um membro da equipe, consulta a auditoria e visualiza sua página pública SSR + `manifest.webmanifest` + `/.well-known/flowsync.json` isolada de outras organizações.
