import bcrypt from 'bcrypt';
import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/http-error.js';

const SALT_ROUNDS = 10;

const userSelect = {
  id: true,
  roles_id: true,
  first_name: true,
  last_name: true,
  email: true,
  phone_number: true,
  status: true,
  last_login: true,
  created_at: true,
  updated_at: true,
  roles: { select: { name: true } },
};

const serialize = ({ roles, ...user }) => ({ ...user, role: roles.name });

// Solo un usuario master puede crear o modificar usuarios master.
const assertCanManageRole = (actor, roleName) => {
  if (roleName === 'master' && actor.role !== 'master') {
    throw new HttpError(403, 'Solo un usuario master puede gestionar usuarios master');
  }
};

const findRole = async (rolesId) => {
  const role = await prisma.roles.findUnique({ where: { id: rolesId } });
  if (!role) throw new HttpError(400, 'El rol (roles_id) especificado no existe');
  return role;
};

export const getUsers = async (req, res) => {
  const users = await prisma.users.findMany({ select: userSelect, orderBy: { id: 'asc' } });
  res.status(200).json({ ok: true, count: users.length, data: users.map(serialize) });
};

export const getUserById = async (req, res) => {
  const user = await prisma.users.findUnique({ where: { id: req.params.id }, select: userSelect });
  if (!user) throw new HttpError(404, 'Usuario no encontrado');
  res.status(200).json({ ok: true, data: serialize(user) });
};

export const createUser = async (req, res) => {
  const { password, ...data } = req.body;

  const role = await findRole(data.roles_id);
  assertCanManageRole(req.user, role.name);

  const existing = await prisma.users.findUnique({ where: { email: data.email } });
  if (existing) throw new HttpError(409, 'Ya existe un usuario con ese correo');

  const user = await prisma.users.create({
    data: { ...data, password: await bcrypt.hash(password, SALT_ROUNDS) },
    select: userSelect,
  });

  res.status(201).json({
    ok: true,
    message: 'Usuario registrado correctamente',
    data: serialize(user),
  });
};

export const updateUser = async (req, res) => {
  const { id } = req.params;
  const { password, ...data } = req.body;

  const current = await prisma.users.findUnique({ where: { id }, include: { roles: true } });
  if (!current) throw new HttpError(404, 'Usuario no encontrado');
  assertCanManageRole(req.user, current.roles.name);

  if (data.roles_id !== undefined) {
    const role = await findRole(data.roles_id);
    assertCanManageRole(req.user, role.name);
  }

  if (data.email && data.email !== current.email) {
    const existing = await prisma.users.findUnique({ where: { email: data.email } });
    if (existing) throw new HttpError(409, 'Ya existe otro usuario con ese correo');
  }

  if (id === req.user.id && data.status && data.status !== 'active') {
    throw new HttpError(400, 'No puedes desactivar tu propio usuario');
  }

  if (password) data.password = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await prisma.users.update({
    where: { id },
    data: { ...data, updated_at: new Date() },
    select: userSelect,
  });

  res.status(200).json({
    ok: true,
    message: 'Usuario actualizado correctamente',
    data: serialize(user),
  });
};

export const deleteUser = async (req, res) => {
  const { id } = req.params;

  const current = await prisma.users.findUnique({ where: { id }, include: { roles: true } });
  if (!current) throw new HttpError(404, 'Usuario no encontrado');
  assertCanManageRole(req.user, current.roles.name);

  if (id === req.user.id) throw new HttpError(400, 'No puedes eliminar tu propio usuario');

  await prisma.users.delete({ where: { id } });

  res.status(200).json({ ok: true, message: 'Usuario eliminado correctamente', id });
};
