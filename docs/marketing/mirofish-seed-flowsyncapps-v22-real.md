# Dossiê Real Pós-Implementação — FlowSyncApps v2.2 (Estado Atual em Produção)

**Data:** 13 de Dezembro de 2026 (Pós-commits `50db59a`, `13060bf`, `9c11453`, `56226d5`)  
**URL:** `https://flowsyncapps.com.br` e `https://flowsyncapps.com.br/profissionais`  
**Objetivo desta simulação:** Auditoria realista **Go / No-Go pré-lançamento** sobre o software que **já está codificado e rodando hoje** (sem contar com promessas futuras).

---

## 1. O que JÁ ESTÁ 100% IMPLEMENTADO no código hoje
1. **App PWA Instalável de Verdade (Android + PC validado):**
   - Ao instalar `flowsyncapps.com.br`, o app abre direto no **Mapa Interativo de Profissionais (`/profissionais?source=pwa`)** com barra inferior fixa estilo app nativo (`🗺️ Mapa` • `🏢 Sou Profissional` • `✨ Planos`), tema escuro `#0B1014`, sem corte horizontal no celular.
   - Mapa **OpenStreetMap + Leaflet** (custo **R\$ 0 de API**, sem chave de mapa) com modo **Mapa escuro / claro** e GPS **"📍 Perto de mim"** calculando distância em km.
2. **14+ Categorias de Profissionais:**
   - Eletrônica, Cabeleireiro, Barbearia, Pedreiro, Diarista, Marceneiro, Eletricista, Ar-Condicionado, Pintor, Pet Shop, Manicure, Estética, Psicólogo/Saúde e Advogado.
3. **Transparência CDC (Separação Pago vs. Orgânico):**
   - Plano pago aparece claramente como **`★ DESTAQUE • PATROCINADO`** (ou `DESTAQUE • PATROCINADO`).
   - Selo **`👍 INDICADO POR VIZINHOS`** aparece exclusivamente quando há indicações reais de clientes.
   - Rodapé explícito de transparência e isenção de responsabilidade + botão **`🚩 Denunciar`** gravando em tabela dedicada (`business_reports`).
4. **Privacidade LGPD para Domicílio (`hide_exact_address`):**
   - Profissionais que atendem em domicílio (diarista, pedreiro, eletricista) marcam um checkbox no `/admin`: a API remove a rua exata da resposta pública, arredonda a coordenada e o mapa desenha um **círculo aproximado do bairro (~650 m)** em vez de pin na porta da casa.
5. **Antifraude Leve nas Indicações + Gatilho de 1 Clique:**
   - Modal **`👍 Indicar`** pede WhatsApp com DDD, gera **hash SHA-256** (não salva o número em texto puro), trava **1 indicação por telefone por profissional** (`409 Conflict` se tentar repetir) e registra `ip_hash`.
   - No `/admin`, botão **`📲 Pedir indicação no WhatsApp`** já abre mensagem pronta com o link `/p/[slug]` para mandar ao cliente após o serviço.
6. **Pré-Orçamento Qualificado + Sinais Locais:**
   - Modal **`💬 Orçamento`** pede 3 itens rápidos antes de abrir o WhatsApp: **(1) Bairro**, **(2) O que precisa / aparelho e defeito**, **(3) Precisa de visita ou retirada em domicílio?**.
   - Cards exibem **`✓ Disponível esta semana`**, **`💬 Orçamento grátis / Taxa de visita`** e lista de **bairros atendidos**.
   - Painel `/admin` conta cliques reais no WhatsApp, indicações e nota média.
7. **Blindagem de Mão Única no Plano Pro (`/p/[slug]`):**
   - Checkbox **`🔒 Blindar minha página própria`** (e automático em `featured`): oculta o link `🗺️ Ver no Mapa` dentro do `/p/[slug]`, garantindo que barbearias/pet shops/lojas nunca vazem clientes pro mapa de concorrentes.
   - Cada negócio também tem seu próprio PWA white-label instalável (`/manifest.webmanifest?slug=...`) e agenda online com cancelamento/remarcação pelo cliente.
8. **Nota Fiscal (NFS-e):** Mantida em **Modo Prévia / Fase 2** (não vendida como ativa hoje).

---

## 2. O que AINDA NÃO ESTÁ PRONTO no código hoje (Gaps Reais)
1. **Cobrança / Upgrade / Pausa no Pix ainda manual:** Não há checkout Pix automático (Asaas/Mercado Pago/Stripe) nem botão "Pausar assinatura" dentro do `/admin` — hoje o upgrade para `DESTAQUE` é feito via WhatsApp do suporte + ativação manual.
2. **Sem trava automática de vagas de Destaque no banco:** A regra de "máximo 3–5 vagas de Destaque por categoria/bairro" ainda depende de controle manual na venda.
3. **Validação de telefone no `👍 Indicar` é por formato + hash único (ainda SEM envio de código OTP no WhatsApp):** Impede o mesmo número votar 2 vezes, mas alguém mal-intencionado com números aleatórios/inventados ainda conseguiria digitar números fictícios enquanto não houver OTP via Uazapi/WhatsApp.
4. **Sem galeria de fotos reais dos serviços / loja:** Cards e perfis mostram ícone da categoria e cor da marca, mas ainda não permitem o profissional subir 3–5 fotos de trabalhos feitos (ex.: reforma, corte, bancada de eletrônica, banho de pet).
5. **Relatório semanal automático no WhatsApp ainda não ativo:** Os números existem no painel `/admin`, mas o disparo automático semanal no WhatsApp (via n8n + Uazapi) ainda precisa ser ligado.
6. **Landing Page (`/`) ainda com texto focado em barbearia/pet shop:** Enquanto o app PWA abre direto no Mapa (`/profissionais`) para todas as profissões, a home `/` ainda tem texto principal focado em *"barbearias, pet shops e salões"*, podendo confundir um pedreiro ou dono de eletrônica que caia na `/` em vez de `/profissionais`.
7. **Cold Start real hoje:** O banco de produção ainda está começando (1 cadastro de teste ativo) — os 30–40 profissionais grátis do 1º bairro piloto ainda precisam ser cadastrados antes de investir em anúncios para moradores.
