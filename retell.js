import express from 'express';
import {
  upsertContact,
  createLead,
  createCall,
  createFieldConfirmation,
} from '../services/crmService.js';
import { buildPendingConfirmationMessage, sendSms } from '../services/twilioService.js';

const router = express.Router();

router.post('/retell/call-completed', async (req, res) => {
  try {
    const payload = req.body;

    const contact = await upsertContact({
      full_name: payload.contact?.full_name,
      callback_number: payload.contact?.phone,
      email: payload.contact?.email,
      preferred_language: payload.contact?.preferred_language,
      source: 'retell',
    });

    const lead = await createLead({
      contactId: contact.id,
      intent: payload.lead?.intent || payload.intent || 'general',
      budget_or_price_range: payload.lead?.budget_or_price_range,
      timeframe: payload.lead?.timeframe,
      area_preference: payload.lead?.area_preference,
      property_type: payload.lead?.property_type,
      next_action: payload.next_action,
    });

    const call = await createCall({
      retell_call_id: payload.retell_call_id,
      agent_id: payload.agent_id,
      contact_id: contact.id,
      lead_id: lead.id,
      summary: payload,
      outcome_tag: payload.outcome_tag,
      appointment_status: payload.appointment?.status || null,
      appointment_datetime_local: payload.appointment?.datetime || null,
      transcript: payload.transcript || null,
      recording_url: payload.recording_url || null,
    });

    const pendingFields = payload.fields_pending_confirmation || [];
    const created = [];

    for (const item of pendingFields) {
      const fc = await createFieldConfirmation({
        callId: call.id,
        fieldName: item.field,
        rawValue: item.raw_value,
        attempts: item.attempts || 2,
      });
      created.push(fc);

      if (contact.phone_e164) {
        const sms = await sendSms({
          to: contact.phone_e164,
          body: buildPendingConfirmationMessage(item.field),
        });
        fc.sms_sid = sms.sid;
      }
    }

    res.json({ ok: true, contact, lead, call, pendingFields: created });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
