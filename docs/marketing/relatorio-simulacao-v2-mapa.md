# Relatório da Simulação Multi-Agente — FlowSyncApps v2 (Mapa de Profissionais Indicados)

**Data:** 13 de Dezembro de 2026  
**Formato:** 8 Personas Brasileiras Reais × 2 Rodadas (Reação Independente → Debate Cruzado sobre Proposta v2.1)  
**Dossiê avaliado:** [mirofish-seed-flowsyncapps-v2-mapa.md](file:///e:/Projeto%20FlowSyncApps/docs/marketing/mirofish-seed-flowsyncapps-v2-mapa.md)

---

## 1. Placar Geral: v2 Atual vs. v2.1 (Pós-Debate)

| Persona | Perfil | Nota R1 (v2 atual) | Nota R2 (v2.1 ajustada) | Ganho | Principal Alavanca |
|---|---|---:|---:|---:|---|
| **Seu José** | Pedreiro / Reformas (48a) | 3,0 / 10 | **7,5 / 10** | **+4,5** | Grátis primeiro, ocultar rua da casa, Pix sem cartão preso |
| **Sandro** | Dono de Eletrônica (39a) | 2,0 / 10 | **6,5 / 10** *(8,0 após 2 consertos)* | **+4,5** | Pré-orçamento com aparelho/defeito + tráfego constante no bairro |
| **Rafael** | Barbearia 3 cadeiras (31a) | 5,0 / 10 | **8,0 / 10** | **+3,0** | `/p/[slug]` 100% blindado (zero link pro mapa) + lembretes WhatsApp |
| **Maria** | Diarista 4 bairros (41a) | 3,0 / 10 *(pagar)* | **7,5 / 10** *(pagar)* / **9,0** *(usar)* | **+4,5** | Raio aproximado do bairro (segurança) + plano autônomo R\$ 19,90 |
| **Carla** | Moradora de condomínio (34a) | 2,5 / 10 | **7,5 / 10** | **+5,0** | 30–40 opções reais no bairro + transparência Patrocinado vs Indicado |
| **Lucas** | Early-adopter IA / Meta Muse (27a) | 6,5 / 10 | **8,3 / 10** | **+1,8** | SSR/JSON-LD com avaliações verificadas + link pós-serviço 1 toque |
| **Fernanda** | Growth Local / Tráfego Pago (32a) | 7,0 / 10 | **8,3 / 10** | **+1,3** | Escassez de vagas Destaque (3–5/bairro) + relatório semanal no Zap |
| **Dr. Eduardo** | Advogado CDC/LGPD *(risco)* | **8,5 / 10 risco** | **1,5–2,5 / 10 risco** *(8,5 maturidade)* | **-7,0 risco** | Separar selo pago (`Patrocinado`), raio aproximado LGPD, antifraude |
| **MÉDIA DE ADOÇÃO (7 personas)** | **Viabilidade do produto** | **4,1 / 10** | **7,7 / 10** | **+3,6 pts** | **Produto validado se aplicar o pacote v2.1** |

> **Veredito unânime:** O pivô para **Mapa de Profissionais do Bairro + Visibilidade Paga** é **muito mais vendável** que vender apenas agenda para autônomos — mas **quebra no mês 1** se for lançado com (a) selo pago chamado "Indicado", (b) mapa vazio na cidade inteira, (c) endereço residencial de autônomos exposto no mapa, (d) avaliações sem trava antifraude ou (e) link do mapa vazando clientes de barbearias/lojas Pro.

---

## 2. As 7 Descobertas Críticas da Simulação

### 1. Nunca vender o selo pago com o nome `INDICADO` (Consenso 8/8 + Risco Procon)
- **Problema:** Carla, Maria, José, Lucas e Dr. Eduardo foram categóricos: cobrar para alguém aparecer como `INDICADO` destrói 100% da confiança e viola os **arts. 36 e 37 do CDC** (publicidade disfarçada).
- **Correção v2.1:**
  - Plano pago = **`★ DESTAQUE • PATROCINADO`** (ou **`DESTAQUE PRO`** com etiqueta discreta *Patrocinado*).
  - Mérito orgânico = **`✓ INDICADO POR VIZINHOS`** (conquistado exclusivamente com avaliações reais verificadas).

### 2. Privacidade & Segurança de quem atende em domicílio (LGPD — Maria, José e Dr. Eduardo)
- **Problema:** Diaristas, pedreiros e eletricistas que trabalham de casa **não podem ter a rua residencial exposta num pin exato no mapa** (risco físico real para mulheres + violação de minimização da LGPD).
- **Correção v2.1:** Adicionar opção **"Atendo em domicílio (ocultar endereço exato — mostrar apenas raio aproximado do bairro)"** no `/admin`. No mapa, renderizar um círculo suave do bairro (sem pin na porta da casa). Apenas lojas físicas (barbearia, eletrônica, pet shop) fazem opt-in para pin exato.

### 3. Blindagem de Mão Única para o Plano Pro (`/p/[slug]` — Rafael)
- **Problema:** Hoje existe um link `🗺️ Ver no Mapa` no topo do `/p/[slug]`. Um dono de barbearia ou pet shop que paga R\$ 59,90/mês jamais vai divulgar seu link no Instagram se o cliente puder clicar ali e cair num mapa cheio de concorrentes.
- **Correção v2.1:** No plano **Pro**, `/p/[slug]` e todas as mensagens de WhatsApp são **100% blindados** (zero link pro mapa, zero concorrentes). O mapa `/profissionais` traz clientes novos *para* o `/p/[slug]`, mas o `/p/[slug]` nunca tira cliente dele.

### 4. Escassez Real: Travar Vagas de `DESTAQUE` por Bairro e Categoria (Fernanda)
- **Problema:** Vender `DESTAQUE` ilimitado para 15 eletricistas no mesmo bairro dilui os cliques, ninguém lucra e todos cancelam no mês 2 (churn de 35–50%).
- **Correção v2.1:** Limitar a **3 a 5 vagas de Destaque por categoria em cada bairro** (*"Restam 2 vagas de Destaque para Eletricista na Aldeota"*). Isso cria urgência real na venda e protege o retorno financeiro de quem paga.

### 5. Antifraude Leve no `👍 Indicar` + Gatilho Pós-Serviço (Dr. Eduardo, Lucas, Rafael)
- **Problema:** Hoje qualquer um vota sem login (auto-indicação fake + ataque de 1 estrela de concorrente). Por outro lado, exigir cadastro longo mata o volume de avaliações (Lucas).
- **Correção v2.1:**
  - Validar indicação com **telefone/WhatsApp** (1 voto por telefone/profissional, salvo em **hash** para LGPD + aviso *"usado apenas para antifraude, sem spam"* + retenção de log IP/data por 6 meses — Marco Civil art. 15).
  - Não esconder críticas legítimas (filtrar apenas ofensa/calúnia + direito de resposta) e adicionar botão **Denunciar** + aviso de isenção (*"Plataforma de conexão; contratação e pagamento direto com o profissional"*).
  - Adicionar botão de 1 clique no `/admin`: **"Pedir indicação no WhatsApp"** (envia link pronto pro cliente avaliar em 15 segundos após o serviço).

### 6. Qualificação do Lead no WhatsApp + Informação que vence o Google Maps (Sandro, Carla, José)
- **Problema:** Sandro (Eletrônica) reclama de curiosos sem filtro; Carla (Moradora) reclama que no Google Maps nunca sabe quem atende o bairro, se cobra taxa de visita ou se tem vaga na semana; José precisa pausar quando pega obra longa.
- **Correção v2.1:**
  - No modal **💬 Orçamento Rápido**, 3 toques rápidos: *(1) Bairro, (2) O que precisa / aparelho e defeito, (3) Precisa de visita ou retirada em casa?*.
  - Exibir no card: **Bairros atendidos**, **Orçamento grátis / Taxa de visita** e tag **Disponível esta semana**.
  - Cobrança no **Pix mensal sem cartão preso** (com opção de pausar quando a agenda lotar).

### 7. Estratégia de Lançamento Hiperlocal & Conta de CAC vs LTV (Fernanda)
- **Não lançar na cidade inteira.** Dominar **1 bairro denso de cada vez** (ex.: Aldeota ou Messejana em Fortaleza) começando por 3–5 categorias urgentes (Eletricista, Ar-Condicionado, Eletrônica, Diarista, Barbearia).
- **Fase A (Dias 1–7, R\$ 0 de mídia):** Cadastrar **30 a 40 profissionais no plano Grátis** (porta a porta / WhatsApp) para garantir 10+ pins/km² — nunca mostrar mapa vazio para o consumidor.
- **Fase B (Dias 8–22, R\$ 800 de mídia hiperlocal):**
  - R\$ 500 em Reels/Stories (raio 3 km do bairro) com dor imediata (*"Ar-condicionado parou ou TV queimou na [Bairro]?"*) → ~1.000 acessos ao mapa filtrado.
  - R\$ 300 em Google Ads local (*"eletricista [bairro]"*, *"eletrônica [bairro]"*).
  - Meta: **150+ cliques no WhatsApp** dos profissionais grátis.
- **Fase C (Conversão sem fricção):** Disparar **relatório semanal no WhatsApp** (*"Você recebeu 11 pedidos de orçamento na Aldeota esta semana! Ative 1 das 4 vagas de Destaque do bairro por R\$ 29,90/mês no Pix"*).
- **Economia Unitária (1 bairro):**
  - Escada de preços validada:
    - **Vitrine Grátis:** R\$ 0 (enche o mapa + prova valor)
    - **Destaque Autônomo (Diarista / individual):** R\$ 19,90/mês
    - **Destaque Bairro (Serviços / Lojas):** R\$ 29,90/mês *(limitado a 3–5 vagas por categoria/bairro)*
    - **Pro App Blindado + Agenda + Lembretes Zap (Barbearia / Pet Shop / Salão):** R\$ 59,90/mês
  - Ticket médio ~R\$ 38/mês × 6 meses = **LTV ~R\$ 228** vs **CAC R\$ 40–60** (4x).
  - Ponto de equilíbrio da mídia do bairro: **~30 pagantes (~R\$ 1.150 MRR)**, migrando para 60%+ tráfego orgânico (SEO local + compartilhamento `/p/[slug]`) até o mês 4.

---

## 3. Plano Técnico Imediato (Pacote v2.1 — Prioridade Máxima)

1. **Corrigir rótulos dos selos (CDC):** Trocar `INDICADO` pago por **`DESTAQUE • PATROCINADO`** e reservar **`INDICADO POR VIZINHOS`** apenas para negócios com indicações orgânicas verificadas (`indications_count >= 1`).
2. **Modo "Atendo em domicílio" (LGPD/Segurança):** Adicionar campo `hide_exact_address` (`boolean`) no perfil + renderizar círculo aproximado (raio ~600m) no mapa Leaflet em vez de pin exato na rua da casa.
3. **Blindar `/p/[slug]` para clientes Pro:** Ocultar o link `🗺️ Ver no Mapa` dentro das páginas individuais de estabelecimentos Pro/pagantes (evita fuga de clientes para concorrentes).
4. **Antifraude + Pré-orçamento + Transparência:**
   - Exigir telefone/WhatsApp no modal `👍 Indicar` (armazenar apenas **SHA-256 hash** na tabela `business_indications` com `UNIQUE(organization_id, phone_hash)` → 1 voto por telefone/profissional, zero spam!).
   - Adicionar campos rápidos no modal `💬 Orçamento` (**Bairro**, **Descrição/Aparelho** e **Visita/Retirada**), **Taxa de visita / Orçamento grátis** no card, botão **Denunciar** e rodapé de isenção de responsabilidade.
   - Adicionar botão **"📲 Pedir indicação no WhatsApp"** no `/admin` (gera link direto para o profissional mandar pro cliente satisfeito).
