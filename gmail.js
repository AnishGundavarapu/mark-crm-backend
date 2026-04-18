import express from 'express';
import { exchangeCodeForTokens, getGmailAuthUrl, sendEmail } from '../services/gmailService.js';

const router = express.Router();

router.get('/oauth/start', (req, res) => {
  res.redirect(getGmailAuthUrl());
});

router.get('/oauth/callback', async (req, res) => {
  try {
    const tokens = await exchangeCodeForTokens(req.query.code);
    res.json({
      message: 'Save the refresh_token in your environment as GMAIL_REFRESH_TOKEN',
      tokens,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/send', async (req, res) => {
  try {
    const result = await sendEmail(req.body);
    res.json({ id: result.data.id, threadId: result.data.threadId });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
