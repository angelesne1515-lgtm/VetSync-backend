import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/http-error.js';

const assertUnique = async ({ dni, email }, excludeId) => {
  if (dni) {
    const found = await prisma.owners.findUnique({ where: { dni } });
    if (found && found.id !== excludeId) {
      throw new HttpError(409, 'Ya existe un propietario con ese DNI');
    }
  }
  if (email) {
    const found = await prisma.owners.findUnique({ where: { email } });
    if (found && found.id !== excludeId) {
      throw new HttpError(409, 'Ya existe un propietario con ese correo');
    }
  }
};

export const getOwners = async (req, res) => {
  const owners = await prisma.owners.findMany({ orderBy: { id: 'desc' } });
  res.status(200).json({ ok: true, count: owners.length, data: owners });
};

export const getOwnerById = async (req, res) => {
  const owner = await prisma.owners.findUnique({
    where: { id: req.params.id },
    include: { pets: { orderBy: { id: 'asc' } } },
  });
  if (!owner) throw new HttpError(404, 'Propietario no encontrado');
  res.status(200).json({ ok: true, data: owner });
};

export const createOwner = async (req, res) => {
  await assertUnique(req.body);
  const owner = await prisma.owners.create({ data: req.body });

  res.status(201).json({
    ok: true,
    message: 'Propietario registrado correctamente',
    data: owner,
  });
};

export const updateOwner = async (req, res) => {
  const { id } = req.params;

  const current = await prisma.owners.findUnique({ where: { id } });
  if (!current) throw new HttpError(404, 'Propietario no encontrado');

  await assertUnique(req.body, id);
  const owner = await prisma.owners.update({
    where: { id },
    data: { ...req.body, updated_at: new Date() },
  });

  res.status(200).json({
    ok: true,
    message: 'Propietario actualizado correctamente',
    data: owner,
  });
};

export const deleteOwner = async (req, res) => {
  const { id } = req.params;

  const current = await prisma.owners.findUnique({
    where: { id },
    include: { _count: { select: { pets: true, invoices: true } } },
  });
  if (!current) throw new HttpError(404, 'Propietario no encontrado');

  if (current._count.pets > 0 || current._count.invoices > 0) {
    throw new HttpError(
      409,
      'No se puede eliminar el propietario porque tiene mascotas o facturas registradas'
    );
  }

  const owner = await prisma.owners.delete({ where: { id } });

  res.status(200).json({
    ok: true,
    message: 'Propietario eliminado correctamente',
    data: owner,
  });
};
