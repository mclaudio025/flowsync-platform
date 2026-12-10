# Guia de Deploy — FlowSyncApps no Easypanel (VPS Contabo) + Supabase Cloud

**VPS Alvo:** Contabo (`161.97.122.119`) rodando **Easypanel v2.37.0** (Traefik + HTTPS automático já ativo)  
**Banco & Auth:** **Supabase Cloud** (`https://spxjajddwnudjxibuujx.supabase.co`) — consumo de **0 MB RAM / 0% CPU extra** na VPS para o banco!

---

## Passo 1 — Aplicar as Migrations no Supabase Cloud (1 única vez)

Abra o **SQL Editor** do seu projeto Supabase Cloud (`spxjajddwnudjxibuujx.supabase.co`) e execute:
- `infrastructure/supabase/supabase_cloud_setup.sql` *(já consolidado com Platform Core + Fiscal 2027 + Business Core + FORCE RLS)*

Depois, em **Project Settings → API** no Supabase, copie:
- `Project URL` (`https://spxjajddwnudjxibuujx.supabase.co`)
- `anon public` key
- `service_role` key *(uso exclusivo no container `flowsync-api` — nunca no frontend!)*

---

## Passo 2 — Subir o Repositório para o GitHub

No seu computador (`e:\Projeto FlowSyncApps`):

```powershell
git add .
git commit -m "feat: FlowSync Platform (Sprints 0-2, Landing, Demos e Fiscal NFS-e 2027)"
git remote add origin https://github.com/SEU-USUARIO/flowsync-platform.git
git push -u origin main
```

---

## Passo 3 — Configurar DNS (Plus Host ou Cloudflare)

Aponte os seguintes registros DNS para o IP da sua VPS Contabo (`161.97.122.119`):

| Tipo | Nome / Host | Destino (Valor) | Uso |
|---|---|---|---|
| `A` | `@` | `161.97.122.119` | Landing Page (`seudominio.com.br`) |
| `A` | `www` | `161.97.122.119` | Redirecionamento / Landing |
| `A` | `api` | `161.97.122.119` | Backend Fastify (`api.seudominio.com.br`) |
| `A` | `*` | `161.97.122.119` | Subdomínios white-label (`salao.seudominio.com.br`) |

> **Para domínio próprio de um cliente** (ex.: `barbeariajoao.com.br`): o cliente cria apenas um registro `A` para `161.97.122.119` (ou `CNAME` para `seudominio.com.br`), e você adiciona esse domínio na aba **Domínios** do serviço `flowsync-web` no Easypanel (o Traefik emite o SSL Let's Encrypt automaticamente!).

---

## Passo 4 — Criar o Projeto `flowsync` no Easypanel

No painel do Easypanel (`http://161.97.122.119:3000`):

1. Clique em **+ Criar Projeto** e dê o nome **`flowsync`**.

### Serviço 1: `flowsync-api` (App)
1. Dentro do projeto `flowsync`, clique em **+ Serviço → App** e nomeie **`flowsync-api`**.
2. Em **Fonte (Source)**: selecione **GitHub** (seu repositório, branch `main`).
3. Em **Build**: escolha **Dockerfile** e informe o caminho:
   ```text
   infrastructure/docker/Dockerfile.api
   ```
4. Em **Ambiente (Environment)**, adicione:
   ```env
   NODE_ENV=production
   API_HOST=0.0.0.0
   API_PORT=4000
   PLATFORM_BASE_DOMAIN=seudominio.com.br
   JWT_SECRET=GERE_UMA_CHAVE_FORTE_COM_64_CARACTERES
   CORS_ORIGINS=https://seudominio.com.br,https://www.seudominio.com.br
   SUPABASE_URL=https://spxjajddwnudjxibuujx.supabase.co
   SUPABASE_ANON_KEY=SUA_ANON_KEY
   SUPABASE_SERVICE_ROLE_KEY=SUA_SERVICE_ROLE_KEY
   ```
5. Em **Domínios (Domains)**:
   - Host: `api.seudominio.com.br`
   - Porta do container: **`4000`**
   - HTTPS: **Ativado**
6. Clique em **Implantar (Deploy)** e valide abrindo `https://api.seudominio.com.br/health` (deve retornar `"status": "ok"` e `"database_mode": "supabase_configured"`).

---

### Serviço 2: `flowsync-web` (App)
1. No mesmo projeto `flowsync`, clique em **+ Serviço → App** e nomeie **`flowsync-web`**.
2. Em **Fonte (Source)**: mesmo repositório GitHub, branch `main`.
3. Em **Build**: escolha **Dockerfile** e informe:
   ```text
   infrastructure/docker/Dockerfile.web
   ```
4. Em **Ambiente (Environment)** *(e marque para enviar como Build Args no Easypanel!)*:
   ```env
   NODE_ENV=production
   PORT=3000
   NEXT_PUBLIC_API_URL=https://api.seudominio.com.br
   INTERNAL_API_URL=http://flowsync_flowsync-api:4000
   NEXT_PUBLIC_PLATFORM_BASE_DOMAIN=seudominio.com.br
   NEXT_PUBLIC_SUPABASE_URL=https://spxjajddwnudjxibuujx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=SUA_ANON_KEY
   ```
   > **Detalhe de performance:** `INTERNAL_API_URL=http://flowsync_flowsync-api:4000` faz o Next.js SSR falar com a API pela rede interna do Docker no Easypanel (< 1 ms, sem sair para a internet!).
5. Em **Domínios (Domains)**:
   - Host: `seudominio.com.br` → Porta **`3000`** (HTTPS Ativado)
   - Host: `www.seudominio.com.br` → Porta **`3000`** (HTTPS Ativado)
   - *(Opcional wildcard / clientes)*: adicione `barbearia.seudominio.com.br` ou o domínio próprio do cliente apontando para a porta **`3000`**!
6. Clique em **Implantar (Deploy)**!

---

## Passo 5 — Conectar seu n8n (já instalado na mesma VPS!)

Como o seu **n8n** já roda na mesma VPS Contabo (projeto `n8n` no Easypanel), você pode conectá-lo diretamente à API via rede interna ou URL pública `https://api.seudominio.com.br` para disparar lembretes e confirmações de agendamento na sua **uazapi**!

---

## Consumo Esperado na sua VPS Contabo
- `flowsync-api` (Fastify Node 22 Alpine): **~60 a 100 MB RAM**
- `flowsync-web` (Next.js standalone Alpine): **~120 a 180 MB RAM**
- **Total adicional na VPS:** **< 300 MB de RAM** (sobrando quase 5 GB livres para `condesync-cftv` e `n8n`!).
