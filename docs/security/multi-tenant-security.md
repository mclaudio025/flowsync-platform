# Segurança Multi-Tenant, RLS e LGPD — FlowSync Platform

## 1. Modelo de Isolamento em 3 Camadas

1. **Camada 1 — Backend (`apps/api` + `packages/tenant-context`):**
   - Nunca confia em `organization_id` enviado arbitrariamente pelo navegador.
   - Para requests humanos: valida JWT do Supabase Auth, consulta associação ativa em `organization_members` e verifica o papel exigido.
   - Para requests públicos/storefront: resolve o tenant estritamente pelo header `Host` validado contra `organization_domains` / `organizations.slug`.
2. **Camada 2 — Banco de Dados (Supabase PostgreSQL):**
   - `ENABLE ROW LEVEL SECURITY` e `FORCE ROW LEVEL SECURITY` em **todas** as tabelas do schema `public`.
   - Funções auxiliares no schema `private` (`private.is_org_member`, `private.has_org_role`) com `SECURITY DEFINER`, `SET search_path = ''`, e `REVOKE ALL` de `PUBLIC` e `anon`.
   - Zero acesso direto do cliente autenticado ou anônimo à tabela `agent_credentials`.
   - Anti-escalação de privilégio: apenas `owner` pode atribuir/alterar o papel `owner`; criação de organizações ocorre via RPC transacional `public.create_organization_with_owner(...)`.
3. **Camada 3 — Agent Gateway (`apps/api/agent`):**
   - Agentes jamais acessam o Supabase diretamente.
   - Credenciais de agentes armazenadas apenas em hash seguro (`credential_hash`), exibidas uma única vez na criação, com validade, revogação imediata e escopos mínimos por organização.

---

## 2. Gestão de Chaves e Segredos

- **Frontend (`apps/web`):** recebe apenas `NEXT_PUBLIC_SUPABASE_ANON_KEY` e `NEXT_PUBLIC_API_URL`.
- **Backend (`apps/api`):** `SUPABASE_SERVICE_ROLE_KEY` existe exclusivamente em variáveis de ambiente do servidor na VPS Contabo e é usada apenas para operações privilegiadas estritamente controladas (validação de credenciais de agentes, gravação de `agent_operations` e `audit_logs`, validação interna de domínios).
- **Logs:** Pino configurado com redação automática (`redact`) de headers `authorization`, `cookie`, `x-api-key` e campos `token`, `credential`, `password`.

---

## 3. Matriz de Testes de Isolamento Multi-Tenant (RLS)

A suíte em `infrastructure/supabase/tests/rls_isolation_test.sql` (executável no Supabase Cloud) valida obrigatoriamente:

1. **Isolamento cross-tenant (SELECT):** Usuário da Org A não enxerga `organizations`, `organization_members`, `organization_domains`, `business_profiles`, `organization_settings`, `agent_integrations`, `agent_operations` nem `audit_logs` da Org B.
2. **Isolamento cross-tenant (UPDATE/INSERT):** Owner da Org A não consegue alterar configurações, perfil comercial nem inserir membros na Org B.
3. **Separação de papéis (RBAC):** `member` da Org A não consegue ler `audit_logs` nem `agent_integrations` e não consegue atualizar `organization_settings`.
4. **Anti-escalação de privilégio:** `admin` da Org A não consegue se promover nem promover terceiros a `owner`.
5. **Proteção de segredos:** Nem `owner` nem `anon` conseguem ler ou inserir linhas em `agent_credentials`.
6. **Onboarding transacional:** `create_organization_with_owner` cria atomicamente organização, membership `owner`, `business_profiles`, `organization_settings` e entrada em `audit_logs`.

---

## 4. Conformidade LGPD & Backup

- **Minimização de dados:** coletar apenas dados essenciais para identificação e confirmação de agendamento/pedido.
- **Direitos do titular:** prever nas Sprints 1–2 endpoints de exportação e anonimização/exclusão de dados de clientes e auditoria de consentimento.
- **Dados sensíveis (ClinicFlow):** vertical de saúde exigirá controles adicionais de criptografia, consentimento explícito e retenção dedicada antes de entrar em produção.
- **Backup & Recuperação:** backups diários gerenciados pelo Supabase Cloud + migrations versionadas no Git + validação trimestral de restauração (*restore drill*) antes do lançamento comercial.
