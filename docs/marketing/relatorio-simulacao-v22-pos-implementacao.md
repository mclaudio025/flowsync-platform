# Relatório da Simulação Pós-Implementação — FlowSyncApps v2.2 → Go/No-Go (v2.3)

**Data:** 13 de Dezembro de 2026  
**Auditoria independente:** **8 novos agentes** (sem memória da simulação anterior) × 2 rodadas sobre o código real em produção (`56226d5`).  
**Dossiê auditado:** [mirofish-seed-flowsyncapps-v22-real.md](file:///e:/Projeto%20FlowSyncApps/docs/marketing/mirofish-seed-flowsyncapps-v22-real.md)

---

## 1. Placar Real: Hoje no Ar (v2.2) vs. Pós Mini-Sprint Final (v2.3)

| Auditor (Novo) | Perfil | Nota Hoje (v2.2) | Nota Pós v2.3 | Veredito Final |
|---|---|---:|---:|---|
| **Seu Antônio** | Pedreiro / Obras (51a) | 6,5 / 10 | **8,2 / 10** | **GO** |
| **Rodrigo** | Dono de Eletrônica (38a) | 6,5 / 10 | **8,0 / 10** | **GO** |
| **Thiago** | Barbearia 3 cadeiras (30a) | 6,5 / 10 | **8,0 / 10** | **GO** |
| **Dona Lúcia** | Diarista 4 bairros (44a) | 6,5 / 10 | **8,5 / 10** | **GO** |
| **Patrícia** | Moradora Fortaleza (36a) | 3,5 / 10 *(vazio)* | **8,0 / 10** | **GO** *(com bairro cheio)* |
| **Bruno** | Tech / PWA / SEO / Muse (28a) | 7,3 / 10 | **8,4 / 10** | **GO** |
| **Camila** | Growth Local / Go-No-Go (34a) | 7,0 / 10 | **8,5 / 10** | **GO APROVADO** |
| **Dra. Beatriz** | Jurídico CDC/LGPD *(risco)* | **3,5 / 10 risco** | **1,5 / 10 risco** | **PODE LANÇAR** |
| **MÉDIA GERAL (7 auditores)** | **Prontidão de Mercado** | **6,1 / 10** | **8,2 / 10** | **8 / 8 GO UNÂNIME** |

### Evolução Histórica das Simulações
- **v2.0 (Mapa inicial):** Adoção `4,1 / 10` | Risco jurídico `8,5 / 10`
- **v2.2 (Código real hoje no ar):** Adoção `6,1 / 10` | Risco jurídico `3,5 / 10`
- **v2.3 (Após os 4 ajustes finais + 1º bairro cheio):** Adoção **`8,2 / 10`** | Risco jurídico **`1,5 / 10`**

---

## 2. O Consenso Unânime: O Mini-Sprint Final (v2.3) Antes de Ir Pra Rua

Os 8 auditores convergiram em **exatamente 4 ajustes enxutos** (e **proibiram** adicionar qualquer outra feature antes dos primeiros 30 pagantes!):

1. **Foto de Perfil (rosto/fachada) + até 3 Fotos Reais de Serviços/Obras**
   - **Por que 6/6 usuários travaram nisso:** Ninguém abre a porta de casa para uma diarista, deixa uma TV cara numa eletrônica ou chama um pedreiro olhando apenas para um ícone colorido.
   - **Regra técnica (Bruno + Dra. Beatriz):** Compressão automática no navegador antes de enviar (**WebP/JPEG ≤ 180 KB**, não pesa no 4G) + **checkbox ativo** declarando autoria e autorização de imagem.
2. **Alinhar a Página Inicial (`/`) com TODAS as profissões do Mapa**
   - Hoje `/` ainda diz *"Feito para barbearias, pet shops e salões"*, fazendo pedreiros, diaristas e donos de eletrônica fecharem o site achando que erraram o link.
   - Reescrever o Hero e subtítulo da `/` para abraçar **todos os profissionais indicados do bairro** + **App próprio para quem tem agenda**.
3. **Barra Inferior do App PWA Focada na Moradora (Patrícia)**
   - Trocar `Mapa • Sou Profissional • Planos` (onde 2/3 falavam de venda) por **`🗺️ Mapa` • `👍 Indicados` • `🏢 Sou Profissional`**, deixando o app com 100% cara de utilidade local para quem busca profissionais.
4. **Publicar `/termos` e `/privacidade` Clicáveis no Rodapé (Dra. Beatriz)**
   - Cobre transparência CDC (arts. 36 e 49 — cancelamento/reembolso do Destaque), isenção de responsabilidade como guia local, bases legais LGPD (GPS, círculo 650m sem rua, telefone em SHA-256 sem spam, `ip_hash` retido 6 meses conforme Marco Civil art. 15) e canal do titular/DPO. Derruba o risco jurídico de **`3,5/10` → `1,5/10`**.

---

## 3. O que NÃO Codar Agora (Disciplina de Lançamento — Camila)

Tudo abaixo **FICA FORA DA v2.3** e só entra depois de validar os primeiros **30 clientes pagantes** no 1º bairro piloto:
- Checkout/pausa automática no Pix → fazer **manual no WhatsApp** (valida preço e demanda sem atrasar 1 semana).
- Trava automática de vagas de Destaque → controlar numa **planilha simples** (máx. 3–5 por categoria no bairro).
- Código OTP via WhatsApp no `👍 Indicar` → **moderação manual** enquanto o bairro tem 30–40 cadastros; ativar OTP na v2.4 ao escalar.
- Relatório semanal automático no WhatsApp → mandar **print/resumo manual** para os primeiros pagantes (aumenta vínculo e retenção).
- Plano Pro de R\$ 59,90/mês → só cobrar após ativar o lembrete automático de WhatsApp (n8n + Uazapi) na conta do cliente; começar vendendo **Vitrine Grátis → Destaque Bairro (R\$ 19,90–29,90/mês no Pix)**.

---

## 4. Checklist de Guerra Pós-v2.3 (Bairro Piloto em Fortaleza)
1. Subir **v2.3** (fotos + home alinhada + barra `Mapa / Indicados / Sou Profissional` + `/termos` e `/privacidade`).
2. **Não gastar R\$ 1 em anúncio ainda:** cadastrar **30 a 40 profissionais reais com foto de rosto/loja** em **1 único bairro denso** (ex.: Aldeota ou Messejana) no plano Grátis.
3. Rodar **R\$ 800 de tráfego hiperlocal por 15 dias** (R\$ 500 Reels raio 3 km + R\$ 300 Google Ads bairro) jogando moradores direto no mapa do bairro.
4. Mostrar os cliques reais no WhatsApp e converter **25%+** para as **3–5 vagas de `DESTAQUE • PATROCINADO`** por categoria!
