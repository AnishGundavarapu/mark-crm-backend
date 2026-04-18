# Mark CRM Starter

A starter backend for your custom real estate CRM with:
- PostgreSQL schema for contacts, leads, calls, field confirmations, appointments, messages, and Gmail threads
- Twilio SMS + WhatsApp send/inbound webhook scaffolding
- Gmail OAuth + send scaffolding
- Retell webhook ingestion for structured call summaries
- Cal.com booking webhook ingestion

## What this starter does

- Stores leads and calls from your AI agent
- Triggers SMS when fields are still pending confirmation after two failed attempts
- Lets you send outbound SMS and WhatsApp through Twilio
- Lets you connect Gmail through OAuth and send email with Gmail API
- Saves appointments created through Cal.com

## What you still need to provide

- Your PostgreSQL database
- Your real Twilio phone number in `.env`
- A Twilio WhatsApp sender if you want production WhatsApp
- A Google Cloud project with Gmail API enabled and OAuth credentials
- Your public webhook URLs (for Retell, Cal.com, and Twilio)

## Quick start

1. Copy `.env.example` to `.env`
2. Fill in your real values:
   - `DATABASE_URL`
   - `TWILIO_ACCOUNT_SID`
   - `TWILIO_AUTH_TOKEN`
   - `TWILIO_SMS_FROM`
   - `TWILIO_WHATSAPP_FROM`
   - Gmail OAuth credentials
3. Create your Postgres database
4. Run the migration:

```bash
npm install
npm run migrate
npm run dev
```

## Twilio setup

### SMS
Set `TWILIO_SMS_FROM` to your Twilio SMS-capable phone number in E.164 format, for example:

```env
TWILIO_SMS_FROM=+15145550123
```

### WhatsApp
For testing, you can use the Twilio Sandbox for WhatsApp. Do not use the Sandbox in production. For production, register a WhatsApp sender tied to your WhatsApp Business Account. Twilio requires the `From` address in `whatsapp:+E164` format.

```env
TWILIO_WHATSAPP_FROM=whatsapp:+15145550123
```

### Inbound webhook URL
Point Twilio Messaging webhooks at:

```text
POST /api/webhooks/twilio/inbound
```

## Gmail setup

1. Create a Google Cloud project
2. Enable the Gmail API
3. Create OAuth credentials
4. Set your redirect URI to:

```text
http://localhost:3000/api/gmail/oauth/callback
```

5. Visit:

```text
GET /api/gmail/oauth/start
```

6. Save the returned `refresh_token` in `.env` as `GMAIL_REFRESH_TOKEN`

## Webhooks to connect

### Retell
Configure your call-complete webhook to send structured data to:

```text
POST /api/webhooks/retell/call-completed
```

Expected payload shape:

```json
{
  "retell_call_id": "call_123",
  "agent_id": "agent_abc",
  "outcome_tag": "buyer_lead",
  "contact": {
    "full_name": "John Smith",
    "phone": "+15145551212",
    "email": "john@example.com",
    "preferred_language": "en"
  },
  "lead": {
    "intent": "buyer",
    "budget_or_price_range": "900000-1200000",
    "timeframe": "30-60 days",
    "area_preference": "Westmount, NDG",
    "property_type": "condo"
  },
  "appointment": {
    "status": "booked",
    "datetime": "2026-04-22T15:30:00-04:00"
  },
  "fields_pending_confirmation": [
    {
      "field": "email",
      "raw_value": "jon@exampl.com",
      "attempts": 2
    }
  ],
  "next_action": "Follow up this afternoon"
}
```

### Cal.com
Point your booking webhook to:

```text
POST /api/webhooks/calcom/booking
```

This starter matches bookings to contacts by email.

## Endpoints

- `GET /api/health`
- `GET /api/gmail/oauth/start`
- `GET /api/gmail/oauth/callback`
- `POST /api/gmail/send`
- `POST /api/messages/sms/send`
- `POST /api/messages/whatsapp/send`
- `POST /api/webhooks/twilio/inbound`
- `POST /api/webhooks/retell/call-completed`
- `POST /api/webhooks/calcom/booking`

## Notes on support and limits

- Twilio supports SMS and WhatsApp through Programmable Messaging.
- Twilio's WhatsApp Sandbox is for testing only; production requires a registered WhatsApp sender.
- WhatsApp business-initiated messages outside the 24-hour customer service window generally require pre-approved templates.
- Gmail sending uses the Gmail API and OAuth; messages are sent via `users.messages.send`.

## Recommended next step

Build a small admin UI on top of this schema next:
- lead inbox
- pending confirmations queue
- contact view
- call timeline
- appointment list
