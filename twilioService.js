import dotenv from 'dotenv';
import twilio from 'twilio';

dotenv.config();

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
export const twilioClient = accountSid && authToken ? twilio(accountSid, authToken) : null;

export async function sendSms({ to, body }) {
  if (!twilioClient) throw new Error('Twilio client is not configured');
  return twilioClient.messages.create({
    from: process.env.TWILIO_SMS_FROM,
    to,
    body,
  });
}

export async function sendWhatsApp({ to, body }) {
  if (!twilioClient) throw new Error('Twilio client is not configured');
  return twilioClient.messages.create({
    from: process.env.TWILIO_WHATSAPP_FROM,
    to: to.startsWith('whatsapp:') ? to : `whatsapp:${to}`,
    body,
  });
}

export function buildPendingConfirmationMessage(fieldName) {
  switch (fieldName) {
    case 'email':
      return 'Hi, this is Mark Esposito\'s assistant. Please reply with the best email address for your appointment details and follow-up. Thank you.';
    case 'full_name':
    case 'first_name':
    case 'last_name':
      return 'Hi, this is Mark Esposito\'s assistant. Just confirming the correct spelling of your full name for our records. Please reply with your full name. Thank you.';
    case 'property_address':
      return 'Hi, this is Mark Esposito\'s assistant. Please reply with the full property address, including unit number if applicable, so we can update your file accurately. Thank you.';
    default:
      return `Hi, this is Mark Esposito's assistant. Please reply to confirm your ${fieldName.replace(/_/g, ' ')}. Thank you.`;
  }
}
