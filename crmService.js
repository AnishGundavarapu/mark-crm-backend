import { query } from '../db.js';

function parseBudget(label) {
  if (!label) return { min: null, max: null, label: null };
  const nums = String(label).match(/[\d,.]+/g)?.map(v => Number(v.replace(/,/g, ''))) || [];
  return {
    min: nums[0] ?? null,
    max: nums[1] ?? null,
    label,
  };
}

export async function upsertContact({ full_name, callback_number, email, preferred_language = null, source = 'retell' }) {
  const fullName = full_name?.trim() || null;
  const parts = fullName ? fullName.split(/\s+/) : [];
  const firstName = parts[0] || null;
  const lastName = parts.length > 1 ? parts.slice(1).join(' ') : null;

  const existing = await query(
    'SELECT * FROM contacts WHERE phone_e164 = $1 OR email = $2 LIMIT 1',
    [callback_number || null, email || null]
  );

  if (existing.rowCount > 0) {
    const contact = existing.rows[0];
    const updated = await query(
      `UPDATE contacts
       SET first_name = COALESCE($2, first_name),
           last_name = COALESCE($3, last_name),
           full_name_raw = COALESCE($4, full_name_raw),
           phone_e164 = COALESCE($5, phone_e164),
           email = COALESCE($6, email),
           preferred_language = COALESCE($7, preferred_language),
           source = COALESCE($8, source)
       WHERE id = $1
       RETURNING *`,
      [contact.id, firstName, lastName, fullName, callback_number || null, email || null, preferred_language, source]
    );
    return updated.rows[0];
  }

  const inserted = await query(
    `INSERT INTO contacts (first_name, last_name, full_name_raw, phone_e164, email, preferred_language, source)
     VALUES ($1,$2,$3,$4,$5,$6,$7)
     RETURNING *`,
    [firstName, lastName, fullName, callback_number || null, email || null, preferred_language, source]
  );
  return inserted.rows[0];
}

export async function createLead({ contactId, intent, budget_or_price_range, timeframe, area_preference, property_type, next_action }) {
  const budget = parseBudget(budget_or_price_range);
  const result = await query(
    `INSERT INTO leads (contact_id, intent, budget_min, budget_max, budget_label, timeframe, area_preference, property_type, next_action)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     RETURNING *`,
    [contactId, intent || 'general', budget.min, budget.max, budget.label, timeframe || null, area_preference || null, property_type || null, next_action || null]
  );
  return result.rows[0];
}

export async function createCall({ retell_call_id, agent_id, contact_id, lead_id, summary, outcome_tag, appointment_status, appointment_datetime_local, transcript, recording_url }) {
  const result = await query(
    `INSERT INTO calls (retell_call_id, agent_id, contact_id, lead_id, summary, outcome_tag, appointment_status, appointment_datetime_local, transcript, recording_url)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     RETURNING *`,
    [retell_call_id || null, agent_id || null, contact_id || null, lead_id || null, summary || {}, outcome_tag || null, appointment_status || null, appointment_datetime_local || null, transcript || null, recording_url || null]
  );
  return result.rows[0];
}

export async function createFieldConfirmation({ callId, fieldName, rawValue, attempts = 2, status = 'pending_confirmation' }) {
  const result = await query(
    `INSERT INTO field_confirmations (call_id, field_name, raw_value, confirmation_attempts, status)
     VALUES ($1,$2,$3,$4,$5)
     RETURNING *`,
    [callId, fieldName, rawValue || null, attempts, status]
  );
  return result.rows[0];
}

export async function logMessage({ contactId, callId, channel, direction, providerSid, from, to, body, deliveryStatus }) {
  const result = await query(
    `INSERT INTO messages (contact_id, call_id, channel, direction, provider_message_sid, from_address, to_address, body, delivery_status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     RETURNING *`,
    [contactId || null, callId || null, channel, direction, providerSid || null, from || null, to || null, body || null, deliveryStatus || null]
  );
  return result.rows[0];
}

export async function createAppointment({ contactId, leadId, calBookingId, calEventId, startTime, endTime, status = 'booked', timezone = 'America/Toronto', bookedByCallId = null }) {
  const result = await query(
    `INSERT INTO appointments (contact_id, lead_id, calcom_booking_id, cal_event_id, start_time, end_time, booking_status, timezone, booked_by_call_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     RETURNING *`,
    [contactId, leadId || null, calBookingId || null, calEventId || null, startTime, endTime || null, status, timezone, bookedByCallId]
  );
  return result.rows[0];
}
