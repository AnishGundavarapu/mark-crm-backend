CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE lead_intent AS ENUM (
  'buyer',
  'seller',
  'renter',
  'investor',
  'relocation',
  'property_inquiry',
  'vendor',
  'general'
);

CREATE TYPE lead_status AS ENUM (
  'new',
  'qualified',
  'unqualified',
  'booked',
  'nurture',
  'closed_won',
  'closed_lost'
);

CREATE TYPE confirmation_status AS ENUM (
  'confirmed',
  'pending_confirmation',
  'failed_confirmation',
  'corrected_by_sms'
);

CREATE TYPE appointment_status AS ENUM (
  'requested',
  'booked',
  'rescheduled',
  'cancelled',
  'completed',
  'no_show'
);

CREATE TYPE message_channel AS ENUM (
  'sms',
  'whatsapp',
  'email'
);

CREATE TYPE message_direction AS ENUM (
  'outbound',
  'inbound'
);

CREATE TYPE transfer_status AS ENUM (
  'none',
  'live_transfer',
  'callback',
  'follow_up'
);

CREATE TABLE contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT,
  last_name TEXT,
  full_name_raw TEXT,
  phone_e164 TEXT,
  email TEXT,
  preferred_language TEXT,
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (phone_e164),
  UNIQUE (email)
);

CREATE TABLE leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  intent lead_intent NOT NULL,
  status lead_status NOT NULL DEFAULT 'new',
  urgency TEXT,
  budget_min NUMERIC(12,2),
  budget_max NUMERIC(12,2),
  budget_label TEXT,
  timeframe TEXT,
  area_preference TEXT,
  property_type TEXT,
  assigned_to TEXT,
  next_action TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  retell_call_id TEXT UNIQUE,
  agent_id TEXT,
  contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL,
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  transcript TEXT,
  summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  outcome_tag TEXT,
  appointment_status appointment_status,
  appointment_datetime_local TIMESTAMPTZ,
  recording_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE field_confirmations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id UUID NOT NULL REFERENCES calls(id) ON DELETE CASCADE,
  field_name TEXT NOT NULL,
  raw_value TEXT,
  normalized_value TEXT,
  confidence NUMERIC(4,3),
  confirmation_attempts INTEGER NOT NULL DEFAULT 0,
  status confirmation_status NOT NULL DEFAULT 'pending_confirmation',
  sms_sent_at TIMESTAMPTZ,
  sms_response_received_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  calcom_booking_id TEXT,
  cal_event_id TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  timezone TEXT NOT NULL DEFAULT 'America/Toronto',
  booking_status appointment_status NOT NULL,
  booked_by_call_id UUID REFERENCES calls(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID REFERENCES contacts(id) ON DELETE CASCADE,
  call_id UUID REFERENCES calls(id) ON DELETE SET NULL,
  channel message_channel NOT NULL,
  direction message_direction NOT NULL,
  provider_message_sid TEXT,
  provider_thread_id TEXT,
  from_address TEXT,
  to_address TEXT,
  body TEXT,
  delivery_status TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE email_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID REFERENCES contacts(id) ON DELETE CASCADE,
  gmail_thread_id TEXT UNIQUE,
  last_message_id TEXT,
  subject TEXT,
  snippet TEXT,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID REFERENCES contacts(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  call_id UUID REFERENCES calls(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  details TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  due_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_contacts_phone ON contacts(phone_e164);
CREATE INDEX idx_contacts_email ON contacts(email);
CREATE INDEX idx_leads_contact_id ON leads(contact_id);
CREATE INDEX idx_calls_contact_id ON calls(contact_id);
CREATE INDEX idx_calls_retell_call_id ON calls(retell_call_id);
CREATE INDEX idx_field_confirmations_call_id ON field_confirmations(call_id);
CREATE INDEX idx_field_confirmations_status ON field_confirmations(status);
CREATE INDEX idx_appointments_contact_id ON appointments(contact_id);
CREATE INDEX idx_messages_contact_id ON messages(contact_id);
CREATE INDEX idx_messages_provider_sid ON messages(provider_message_sid);

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_contacts_updated_at BEFORE UPDATE ON contacts FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_leads_updated_at BEFORE UPDATE ON leads FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_field_confirmations_updated_at BEFORE UPDATE ON field_confirmations FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_appointments_updated_at BEFORE UPDATE ON appointments FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_email_threads_updated_at BEFORE UPDATE ON email_threads FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_tasks_updated_at BEFORE UPDATE ON tasks FOR EACH ROW EXECUTE FUNCTION set_updated_at();
