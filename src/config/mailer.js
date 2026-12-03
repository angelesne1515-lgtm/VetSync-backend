import nodemailer from 'nodemailer';
import { env } from './env.js';

// Transporter: la conexión con el servidor SMTP que envía los correos.
export const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465, // 465 usa SSL directo; 587 usa STARTTLS
  auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
});
