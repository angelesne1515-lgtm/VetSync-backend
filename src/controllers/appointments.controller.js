import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/http-error.js';
import { toDate, toTime, formatDate, formatTime } from '../utils/format.js';
import { broadcast } from '../sse/events.js';

const includeRelations = {
  pets: {
    select: {
      name: true,
      species: true,
      owners: { select: { first_name: true, last_name: true } },
    },
  },
  veterinarians: {
    select: { users: { select: { first_name: true, last_name: true } } },
  },
};

const serialize = ({ pets, veterinarians, ...appointment }) => ({
  ...appointment,
  appointment_date: formatDate(appointment.appointment_date),
  time_slot: formatTime(appointment.time_slot),
  ...(pets && {
    pet_name: pets.name,
    species: pets.species,
    owner_name: `${pets.owners.first_name} ${pets.owners.last_name}`,
  }),
  ...(veterinarians && {
    vet_name: `${veterinarians.users.first_name} ${veterinarians.users.last_name}`,
  }),
});

const toData = ({ appointment_date, time_slot, ...rest }) => ({
  ...rest,
  ...(appointment_date !== undefined && { appointment_date: toDate(appointment_date) }),
  ...(time_slot !== undefined && { time_slot: toTime(time_slot) }),
});

const assertReferencesExist = async ({ pet_id, vet_id }) => {
  if (pet_id !== undefined) {
    const pet = await prisma.pets.findUnique({ where: { id: pet_id }, select: { id: true } });
    if (!pet) throw new HttpError(400, 'La mascota (pet_id) especificada no existe');
  }
  if (vet_id !== undefined) {
    const vet = await prisma.veterinarians.findUnique({ where: { id: vet_id }, select: { id: true } });
    if (!vet) throw new HttpError(400, 'El veterinario (vet_id) especificado no existe');
  }
};

const assertNoConflict = async ({ vet_id, appointment_date, time_slot, status }, excludeId, message) => {
  if (status === 'cancelled') return;

  const conflict = await prisma.appointments.findFirst({
    where: {
      vet_id,
      appointment_date,
      time_slot,
      status: { not: 'cancelled' },
      ...(excludeId && { id: { not: excludeId } }),
    },
    select: { id: true },
  });

  if (conflict) throw new HttpError(409, message);
};

const findOrFail = async (id) => {
  const appointment = await prisma.appointments.findUnique({ where: { id } });
  if (!appointment) throw new HttpError(404, 'Cita no encontrada');
  return appointment;
};

export const getAppointments = async (req, res) => {
  const appointments = await prisma.appointments.findMany({
    include: includeRelations,
    orderBy: [{ appointment_date: 'asc' }, { time_slot: 'asc' }],
  });

  res.status(200).json({
    ok: true,
    count: appointments.length,
    data: appointments.map(serialize),
  });
};

export const getAppointmentById = async (req, res) => {
  const appointment = await prisma.appointments.findUnique({
    where: { id: req.params.id },
    include: includeRelations,
  });
  if (!appointment) throw new HttpError(404, 'Cita no encontrada');

  res.status(200).json({ ok: true, data: serialize(appointment) });
};

export const createAppointment = async (req, res) => {
  const data = toData(req.body);

  await assertReferencesExist(data);
  await assertNoConflict(
    data,
    null,
    'El veterinario ya tiene una cita registrada en esa fecha y hora'
  );

  const appointment = await prisma.appointments.create({ data, include: includeRelations });
  const payload = serialize(appointment);
  broadcast('appointment.created', payload);

  res.status(201).json({
    ok: true,
    message: 'Cita registrada correctamente',
    data: payload,
  });
};

export const updateAppointment = async (req, res) => {
  const { id } = req.params;
  const current = await findOrFail(id);
  const data = toData(req.body);

  await assertReferencesExist(data);
  await assertNoConflict(
    { ...current, ...data },
    id,
    'El veterinario ya tiene otra cita en esa fecha y hora'
  );

  const appointment = await prisma.appointments.update({
    where: { id },
    data: { ...data, updated_at: new Date() },
    include: includeRelations,
  });
  const payload = serialize(appointment);
  broadcast('appointment.updated', payload);

  res.status(200).json({
    ok: true,
    message: 'Cita actualizada correctamente',
    data: payload,
  });
};

export const updateAppointmentStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const current = await findOrFail(id);

  await assertNoConflict(
    { ...current, status },
    id,
    'Conflicto de horario: ya existe otra cita activa para ese veterinario'
  );

  const appointment = await prisma.appointments.update({
    where: { id },
    data: { status, updated_at: new Date() },
    include: includeRelations,
  });
  const payload = serialize(appointment);
  broadcast('appointment.updated', payload);

  res.status(200).json({
    ok: true,
    message: 'Estado de la cita actualizado correctamente',
    data: payload,
  });
};

export const deleteAppointment = async (req, res) => {
  const { id } = req.params;
  await findOrFail(id);

  const appointment = await prisma.appointments.delete({ where: { id } });
  const payload = serialize(appointment);
  broadcast('appointment.deleted', { id });

  res.status(200).json({
    ok: true,
    message: 'Cita eliminada correctamente',
    data: payload,
  });
};
