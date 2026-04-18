import express from 'express';
import { logMessage } from '../services/crmService.js';

const router = express.Router();

router.post('/twilio/inbound', async (req, res) => {
  try {
    const from = req.body.From;
    const to = req.body.To;
    const body = req.body.Body;
    const sid = req.body.MessageSid;
    const channel = String(from || '').startsWith('whatsapp:') ? 'whatsapp' : 'sms';

    await logMessage({
      channel,
      direction: 'inbound',
      providerSid: sid,
      from,
      to,
      body,
      deliveryStatus: 'received',
    });

    res.type('text/xml').send('<Response></Response>');
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
