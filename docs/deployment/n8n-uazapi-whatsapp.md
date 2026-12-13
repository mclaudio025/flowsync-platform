# Integração Automática WhatsApp: FlowSyncApps + n8n + Uazapi

Com o **n8n** já rodando na mesma VPS Contabo (`161.97.122.119`), você conecta confirmações e avisos automáticos no WhatsApp em **5 minutos** com apenas **2 nós no n8n**.

---

## 1. Como funciona o Webhook do FlowSyncApps

Sempre que um agendamento é criado (`booking.created` — pelo app PWA `/p/[slug]`, pelo painel Admin ou pelo Meta Muse) ou cancelado (`booking.cancelled`), o `flowsync-api` dispara automaticamente um `POST` em JSON (sem travar a resposta do usuário) para a variável `BOOKING_WEBHOOK_URL`:

```json
{
  "event": "booking.created",
  "timestamp": "2026-12-13T15:00:00.000Z",
  "organization": {
    "id": "uuid",
    "slug": "eletricista",
    "display_name": "Carlos Eletricista",
    "phone": "+55 85 99999-0000"
  },
  "booking": {
    "id": "uuid",
    "date": "2026-12-14",
    "start_time": "14:00",
    "end_time": "15:00",
    "status": "confirmed",
    "source": "pwa",
    "notes": null
  },
  "service": {
    "id": "uuid",
    "name": "Visita Técnica & Orçamento",
    "price_cents": 8000,
    "price_brl": "R$ 80,00"
  },
  "professional": {
    "id": "uuid",
    "name": "Carlos"
  },
  "customer": {
    "id": "uuid",
    "name": "João Silva",
    "phone": "85988887777"
  },
  "messages": {
    "for_customer": "Olá João Silva! Seu agendamento em Carlos Eletricista está confirmado para 14/12/2026 às 14:00 (Visita Técnica & Orçamento — R$ 80,00).",
    "for_business": "Novo agendamento em Carlos Eletricista! Cliente: João Silva (85988887777) • Visita Técnica & Orçamento (R$ 80,00) • 14/12/2026 às 14:00 com Carlos."
  }
}
```

### Headers de segurança enviados
- `X-FlowSync-Event`: `booking.created` ou `booking.cancelled`
- `X-FlowSync-Webhook-Secret`: o segredo configurado em `BOOKING_WEBHOOK_SECRET`
- `X-FlowSync-Signature`: assinatura `HMAC-SHA256` do corpo JSON

---

## 2. Configurar os 2 nós no seu n8n

1. No **n8n**, crie um novo workflow chamado **`FlowSync — WhatsApp Agendamentos`**.
2. **Nó 1 — Webhook:**
   - Method: **`POST`**
   - Path: **`flowsync-booking`**
   - Copie a **Production URL** (ex.: `https://seu-n8n/webhook/flowsync-booking` ou via rede interna `http://n8n_n8n:5678/webhook/flowsync-booking`).
3. **Nó 2A — HTTP Request (Avisar o Cliente na Uazapi):**
   - Method: **`POST`**
   - URL: `https://SUA-INSTANCIA.uazapi.com/send/text`
   - Header: `token: SEU_TOKEN_UAZAPI`
   - JSON Body:
     ```json
     {
       "number": "55{{ $json.body.customer.phone.replace(/\\D/g, '') }}",
       "text": "{{ $json.body.messages.for_customer }}"
     }
     ```
4. **Nó 2B — HTTP Request (Avisar o Profissional/Dono na Uazapi):**
   - Mesmo endpoint da Uazapi, usando um `IF` para checar se `$json.body.organization.phone` está preenchido:
     ```json
     {
       "number": "55{{ $json.body.organization.phone.replace(/\\D/g, '') }}",
       "text": "{{ $json.body.messages.for_business }}"
     }
     ```
5. Ative o workflow (**Active = ON**).

---

## 3. Ativar no Easypanel (`flowsync-api` e `flowsync-web`)

1. No serviço **`flowsync-api` → Ambiente**, adicione estas 2 linhas e clique em **Implantar**:
   ```env
   BOOKING_WEBHOOK_URL=https://SEU-N8N/webhook/flowsync-booking
   BOOKING_WEBHOOK_SECRET=coloque-um-segredo-forte-aqui
   ```
2. No serviço **`flowsync-web` → Ambiente** (para ativar o botão real de suporte humano no WhatsApp na landing e no Admin), adicione seu número com DDI+DDD (apenas dígitos) e clique em **Implantar**:
   ```env
   SUPPORT_WHATSAPP=5585999990000
   ```
