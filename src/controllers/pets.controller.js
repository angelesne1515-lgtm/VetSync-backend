import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/http-error.js';
import { toDate, formatDate } from '../utils/format.js';

const includeOwner = { owners: { select: { first_name: true, last_name: true } } };

const serialize = ({ owners, ...pet }) => ({
  ...pet,
  birth_date: formatDate(pet.birth_date),
  ...(owners && { owner_name: `${owners.first_name} ${owners.last_name}` }),
});

const toData = ({ birth_date, ...rest }) => ({
  ...rest,
  ...(birth_date !== undefined && { birth_date: birth_date ? toDate(birth_date) : null }),
});

const assertOwnerExists = async (ownerId) => {
  const owner = await prisma.owners.findUnique({ where: { id: ownerId }, select: { id: true } });
  if (!owner) throw new HttpError(400, 'El dueño (owner_id) especificado no existe');
};

export const getPets = async (req, res) => {
  const pets = await prisma.pets.findMany({ include: includeOwner, orderBy: { id: 'asc' } });
  res.status(200).json({ ok: true, count: pets.length, data: pets.map(serialize) });
};

export const getPetById = async (req, res) => {
  const pet = await prisma.pets.findUnique({ where: { id: req.params.id }, include: includeOwner });
  if (!pet) throw new HttpError(404, 'Mascota no encontrada');
  res.status(200).json({ ok: true, data: serialize(pet) });
};

export const createPet = async (req, res) => {
  await assertOwnerExists(req.body.owner_id);
  const pet = await prisma.pets.create({ data: toData(req.body) });

  res.status(201).json({
    ok: true,
    message: 'Mascota registrada correctamente',
    data: serialize(pet),
  });
};

export const updatePet = async (req, res) => {
  const { id } = req.params;

  const current = await prisma.pets.findUnique({ where: { id }, select: { id: true } });
  if (!current) throw new HttpError(404, 'Mascota no encontrada');

  if (req.body.owner_id !== undefined) await assertOwnerExists(req.body.owner_id);

  const pet = await prisma.pets.update({
    where: { id },
    data: { ...toData(req.body), updated_at: new Date() },
  });

  res.status(200).json({
    ok: true,
    message: 'Mascota actualizada correctamente',
    data: serialize(pet),
  });
};

export const deletePet = async (req, res) => {
  const { id } = req.params;

  const current = await prisma.pets.findUnique({
    where: { id },
    include: { _count: { select: { appointments: true } } },
  });
  if (!current) throw new HttpError(404, 'Mascota no encontrada');

  if (current._count.appointments > 0) {
    throw new HttpError(409, 'No se puede eliminar la mascota porque tiene citas registradas');
  }

  const pet = await prisma.pets.delete({ where: { id } });

  res.status(200).json({
    ok: true,
    message: 'Mascota eliminada correctamente',
    data: serialize(pet),
  });
};
