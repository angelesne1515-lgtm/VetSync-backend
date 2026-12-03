import nodemailer from 'nodemailer';
import { transporter } from '../config/mailer.js';
import { env } from '../config/env.js';

export const sendNewPasswordEmail = async ({ to, firstName, newPassword }) => {
  const info = await transporter.sendMail({
    from: env.MAIL_FROM,
    to,
    subject: 'Recuperación de contraseña',
    text: `Hola ${firstName}, tu nueva contraseña es: ${newPassword}`,
    html: `<p>Hola ${firstName},</p>
<p>Tu nueva contraseña es: <strong>${newPassword}</strong></p>
<p>Inicia sesión con ella y cámbiala lo antes posible.</p>`,
  });

  // Solo con Ethereal: enlace para ver el correo en el navegador sin iniciar sesión.
  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) console.log(`Vista previa del correo: ${previewUrl}`);

  return info;
};
