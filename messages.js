import express from 'express';
import { logMessage } from '../services/crmService.js';
import { sendSms, sendWhatsApp } from '../services/twilioService.js';

const router = express.Router();

router.post('/sms/send', async (req, res) => {
  try {
    const msg = await sendSms(req.body);
    await logMessage({
      contactId: req.body.contactId,
      callId: req.body.callId,
      channel: 'sms',
      direction: 'outbound',
      providerSid: msg.sid,
      from: msg.from,
      to: msg.to,
      body: req.body.body,
      deliveryStatus: msg.status,
    });
    res.json({ sid: msg.sid, status: msg.status });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/whatsapp/send', async (req, res) => {
  try {
    const msg = await sendWhatsApp(req.body);
    await logMessage({
      contactId: req.body.contactId,
      callId: req.body.callId,
      channel: 'whatsapp',
      direction: 'outbound',
      providerSid: msg.sid,
      from: msg.from,
      to: msg.to,
      body: req.body.body,
      deliveryStatus: msg.status,
    });
    res.json({ sid: msg.sid, status: msg.status });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
