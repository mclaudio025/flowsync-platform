# Infraestrutura Supabase — FlowSync Platform

## Arquivos
- `migrations/20261204000100_flowsync_foundation.sql` — Migration fundadora multi-tenant com `FORCE ROW LEVEL SECURITY`, `organization_domains`, máquina de estados completa de `agent_operations`, proteção contra escalação de privilégio e RPCs `create_organization_with_owner` + `get_public_business_by_slug`.
- `tests/rls_isolation_test.sql` — Suíte transacional (`BEGIN ... ROLLBACK`) validando isolamento cross-tenant, bloqueio total de `agent_credentials` no cliente, RBAC e proteção contra auto-promoção para `owner`.

## Como Aplicar e Validar no Supabase Cloud

### Opção A — Via MCP Supabase (nesta IDE)
1. Configure/atualize o token `SUPABASE_ACCESS_TOKEN` na configuração do servidor MCP `supabase`.
2. Peça ao assistente para aplicar `20261204000100_flowsync_foundation.sql` via `apply_migration` e executar `rls_isolation_test.sql` via `execute_sql` + `get_advisors`.

### Opção B — Via Supabase Dashboard (SQL Editor) ou Supabase CLI
1. Abra o SQL Editor do projeto `dcovvvvnhhntayfppncq.supabase.co`.
2. Execute o conteúdo de `migrations/20261204000100_flowsync_foundation.sql`.
3. Execute `tests/rls_isolation_test.sql` e confirme a mensagem `ALL FLOWSYNC MULTI-TENANT RLS TESTS PASSED!` (nenhum dado de teste permanece salvo graças ao `ROLLBACK`).
