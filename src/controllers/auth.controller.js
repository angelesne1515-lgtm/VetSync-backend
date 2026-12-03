import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { HttpError } from '../utils/http-error.js';
import { generateRandomPassword } from '../utils/password.js';
import { sendNewPasswordEmail } from '../utils/mail.js';

export const login = async (req, res) => {
  const { email, password } = req.body;

  const user = await prisma.users.findUnique({
    where: { email },
    include: { roles: true },
  });

  const isPasswordValid = user ? await bcrypt.compare(password, user.password) : false;

  if (!isPasswordValid) {
    throw new HttpError(401, 'Credenciales inválidas');
  }

  if (user.status !== 'active') {
    throw new HttpError(403, 'Tu usuario no está activo. Contacta al administrador');
  }

  if (!user.roles?.is_active) {
    throw new HttpError(403, 'Tu usuario no tiene un rol activo asignado');
  }

  await prisma.users.update({
    where: { id: user.id },
    data: { last_login: new Date() },
  });

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.roles.name },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );

  res.status(200).json({
    ok: true,
    message: 'Inicio de sesión exitoso',
    token,
    user: {
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      role: user.roles.name,
    },
  });
};

export const me = async (req, res) => {
  const user = await prisma.users.findUnique({
    where: { id: req.user.id },
    select: {
      id: true,
      first_name: true,
      last_name: true,
      email: true,
      phone_number: true,
      status: true,
      last_login: true,
      roles: { select: { name: true } },
    },
  });

  if (!user) throw new HttpError(404, 'Usuario no encontrado');

  const { roles, ...rest } = user;
  res.status(200).json({ ok: true, data: { ...rest, role: roles.name } });
};

export const forgotPassword = async (req, res) => {
  const { email } = req.body;

  const user = await prisma.users.findUnique({ where: { email } });
  if (!user) throw new HttpError(404, 'El email no existe');

  const newPassword = generateRandomPassword();
  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await prisma.users.update({
    where: { id: user.id },
    data: { password: hashedPassword, updated_at: new Date() },
  });

  try {
    await sendNewPasswordEmail({ to: user.email, firstName: user.first_name, newPassword });
  } catch (error) {
    // Si el correo falla, se restaura la contraseña anterior para no dejar al usuario sin acceso.
    await prisma.users.update({ where: { id: user.id }, data: { password: user.password } });
    console.error('Error enviando el correo de recuperación:', error.message);
    throw new HttpError(502, 'No se pudo enviar el correo. Intenta de nuevo más tarde');
  }

  res.status(200).json({
    ok: true,
    message: 'Se envió una nueva contraseña a tu correo electrónico',
  });
};
