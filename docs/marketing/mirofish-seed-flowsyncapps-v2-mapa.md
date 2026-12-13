# Dossiê Semente — FlowSyncApps v2 (Mapa de Profissionais Indicados + Agenda/PWA)

**Data:** Dezembro de 2026  
**URL em produção:** `https://flowsyncapps.com.br` e `https://flowsyncapps.com.br/profissionais`  
**Status técnico:** No ar (Next.js 15 + Fastify API + Supabase Cloud + OpenStreetMap/Leaflet custo R\$ 0 + Android/PC PWA instalável validado).

---

## 1. Nova Tese de Produto (Pivô v2)
Em vez de vender apenas um sistema de agendamento ou prometer emissão de nota fiscal ativa antes da hora, o **FlowSyncApps v2** se posiciona como **um Mapa Interativo de Profissionais e Estabelecimentos Indicados no Bairro**, integrado ao Google, WhatsApp e Meta Muse:

- **Para o morador/consumidor (100% grátis, sem baixar app da Play Store):**
  - Abre o mapa (`/profissionais`), escolhe o bairro ou clica em **"📍 Perto de mim"** (GPS), filtra por categoria (**Eletrônica, Cabeleireiro, Barbearia, Pedreiro, Diarista, Marceneiro, Eletricista, Ar-Condicionado, Pintor, Pet Shop, Manicure**) e vê os pins coloridos no mapa + cards **"Mais indicados do seu bairro"** (nota `★`, quantidade de indicações de vizinhos e frase curta de avaliação).
  - Pode **Agendar Horário** direto no app da loja (`/p/[slug]`, instalável como PWA) **OU** clicar em **💬 Pedir Orçamento no WhatsApp** (abre mensagem pronta no WhatsApp do profissional para serviços sob medida como pedreiro, eletrônica, marceneiro, eletricista).
  - Pode clicar em **👍 Indicar** (atualmente sem exigir login: informa nome, bairro opcional, estrelas 1–5 e frase curta) para recomendar o profissional para outros vizinhos.

- **Para o profissional / estabelecimento (Monetização):**
  - **Vitrine Grátis no Mapa (`free`):** Pode criar conta em 1 minuto, marcar o pin no mapa (GPS ou endereço), listar bairros atendidos e aparecer na busca básica.
  - **Plano Pago — Estabelecimento Indicado / Destaque (`indicated` / `featured`):** O usuário paga mensalidade recorrente para ficar **sempre visível no topo da lista e do mapa** (selo **`★ DESTAQUE`** ou **`✓ INDICADO`**, pin maior com aro dourado sempre por cima no mapa) + **Página/App PWA Próprio sem concorrentes** + **Agenda Online** + **Painel de Desempenho no Bairro** (mostra quantas indicações recebeu e quantas pessoas clicaram no WhatsApp dele).
  - **Preços em teste na simulação:**
    - Opção A: **Indicado no Mapa R\$ 29,90/mês** (selo + prioridade no mapa + botão WhatsApp) e **Pro Completo R\$ 59,90/mês** (Destaque topo do mapa + App PWA próprio + Agenda + Lembretes WhatsApp).
    - Opção B: **Plano Único Destaque + App R\$ 49,90/mês** (ou R\$ 399/ano no Pix).
  - **Nota Fiscal (NFS-e):** Mantida em **Modo Prévia / Fase 2** (não é prometida como ativa hoje; só entrará como upgrade quando a regulamentação da reforma tributária estabilizar).

---

## 2. Fatos Reais e Vulnerabilidades Atuais (Transparência Total)
1. **Mapa começando do zero (Cold Start):** Hoje há poucos estabelecimentos reais cadastrados (fase de lançamento inicial em Fortaleza/CE). Se um morador abrir o mapa em uma cidade/bairro sem cadastros, verá poucos ou nenhum pin.
2. **Botão `👍 Indicar` público sem autenticação:** Qualquer pessoa (inclusive o próprio profissional ou um concorrente) pode enviar indicações/avaliações hoje, pois não há verificação por WhatsApp/SMS, limite de IP ou moderação ainda.
3. **Concorrência direta:** Google Maps (gratuito e gigante), GetNinjas (cobra por lead/moeda, odiado por muitos profissionais), grupos de WhatsApp de condomínio/bairro, e Instagram.
4. **Selo pago `DESTAQUE` vs `INDICADO`:** Misturar "pagou para aparecer" com "indicado por vizinhos" pode gerar dúvida de confiança ou questionamento legal se não ficar transparente o que é impulsionado/verificado vs indicação orgânica.
5. **Distribuição:** Sem app na Play Store (usa Web/PWA instalável), depende de tráfego via anúncios locais (Instagram/TikTok/Google), boca a boca de profissionais compartilhando o link `/p/[slug]` e descoberta via Google/Meta Muse.
