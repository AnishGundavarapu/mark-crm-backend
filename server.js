import express from 'express';
import dotenv from 'dotenv';
import healthRoutes from './routes/health.js';
import gmailRoutes from './routes/gmail.js';
import messageRoutes from './routes/messages.js';
import twilioRoutes from './routes/twilio.js';
import retellRoutes from './routes/retell.js';
import calcomRoutes from './routes/calcom.js';

dotenv.config();
const app = express();

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/api', healthRoutes);
app.use('/api/gmail', gmailRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/webhooks', twilioRoutes);
app.use('/api/webhooks', retellRoutes);
app.use('/api/webhooks', calcomRoutes);

app.listen(process.env.PORT || 3000, () => {
  console.log(`CRM starter listening on port ${process.env.PORT || 3000}`);
});
