import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/http-error.js';
import { toDate, formatDate, formatTime } from '../utils/format.js';

const NOT_FOUND = 'Expediente médico no encontrado';

const toData = ({ booster_date, applied_vaccine, ...rest }) => ({
  ...rest,
  ...(applied_vaccine !== undefined && { applied_vaccine: applied_vaccine || null }),
  ...(booster_date !== undefined && { booster_date: booster_date ? toDate(booster_date) : null }),
});

const serialize = (record) => ({
  ...record,
  booster_date: formatDate(record.booster_date),
});

export const getMedicalRecords = async (req, res) => {
  const { pet_id, appointment_id } = req.validatedQuery;

  const records = await prisma.medical_records.findMany({
    where: {
      ...(appointment_id && { appointment_id }),
      ...(pet_id && { appointments: { pet_id } }),
    },
    include: {
      appointments: {
        select: {
          appointment_date: true,
          time_slot: true,
          status: true,
          pets: {
            select: {
              id: true,
              name: true,
              species: true,
              owners: { select: { id: true, first_name: true, last_name: true } },
            },
          },
        },
      },
    },
    orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
  });

  res.status(200).json({
    ok: true,
    data: records.map(({ appointments: a, ...record }) => ({
      ...serialize(record),
      appointment_date: formatDate(a.appointment_date),
      time_slot: formatTime(a.time_slot),
      appointment_status: a.status,
      pet_id: a.pets.id,
      pet_name: a.pets.name,
      species: a.pets.species,
      owner_id: a.pets.owners.id,
      owner_first_name: a.pets.owners.first_name,
      owner_last_name: a.pets.owners.last_name,
    })),
  });
};

export const getMedicalRecordById = async (req, res) => {
  const record = await prisma.medical_records.findUnique({
    where: { id: req.params.id },
    include: {
      appointments: {
        select: {
          pet_id: true,
          vet_id: true,
          appointment_date: true,
          time_slot: true,
          pets: { select: { name: true } },
        },
      },
    },
  });
  if (!record) throw new HttpError(404, NOT_FOUND);

  const { appointments: a, ...rest } = record;
  res.status(200).json({
    ok: true,
    data: {
      ...serialize(rest),
      pet_id: a.pet_id,
      vet_id: a.vet_id,
      appointment_date: formatDate(a.appointment_date),
      time_slot: formatTime(a.time_slot),
      pet_name: a.pets.name,
    },
  });
};

export const createMedicalRecord = async (req, res) => {
  const { appointment_id } = req.body;

  const appointment = await prisma.appointments.findUnique({
    where: { id: appointment_id },
    select: { id: true, medical_records: { select: { id: true } } },
  });
  if (!appointment) throw new HttpError(404, 'La cita indicada no existe');
  if (appointment.medical_records) {
    throw new HttpError(409, 'Ya existe un expediente médico registrado para esa cita');
  }

  const record = await prisma.medical_records.create({ data: toData(req.body) });
  res.status(201).json({ ok: true, data: serialize(record) });
};

export const updateMedicalRecord = async (req, res) => {
  const { id } = req.params;

  const current = await prisma.medical_records.findUnique({ where: { id }, select: { id: true } });
  if (!current) throw new HttpError(404, NOT_FOUND);

  const record = await prisma.medical_records.update({
    where: { id },
    data: { ...toData(req.body), updated_at: new Date() },
  });

  res.status(200).json({ ok: true, data: serialize(record) });
};

export const deleteMedicalRecord = async (req, res) => {
  const { id } = req.params;

  const current = await prisma.medical_records.findUnique({ where: { id }, select: { id: true } });
  if (!current) throw new HttpError(404, NOT_FOUND);

  await prisma.medical_records.delete({ where: { id } });
  res.status(200).json({ ok: true, message: 'Expediente médico eliminado', id });
};
