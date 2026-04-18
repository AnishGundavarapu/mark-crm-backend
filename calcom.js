import express from 'express';
import { createAppointment } from '../services/crmService.js';
import { query } from '../db.js';

const router = express.Router();

router.post('/calcom/booking', async (req, res) => {
  try {
    const payload = req.body;
    const contactEmail = payload?.attendee?.email || payload?.responses?.email || null;

    const result = await query('SELECT id FROM contacts WHERE email = $1 LIMIT 1', [contactEmail]);
    const contactId = result.rows[0]?.id;

    if (!contactId) {
      return res.status(202).json({ ok: true, message: 'Booking received; no matching contact found by email yet.' });
    }

    const appointment = await createAppointment({
      contactId,
      calBookingId: payload.id || null,
      calEventId: payload.uid || null,
      startTime: payload.startTime,
      endTime: payload.endTime || null,
      status: 'booked',
      timezone: payload.timeZone || 'America/Toronto',
    });

    res.json({ ok: true, appointment });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
