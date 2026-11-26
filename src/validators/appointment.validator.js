import { z } from 'zod';

const appointmentStatusEnum = z.enum(['pending', 'completed', 'cancelled']);

export const createAppointmentSchema = z.object({
  pet_id: z.coerce.number().int().positive('El pet_id debe ser un número positivo'),
  vet_id: z.coerce.number().int().positive('El vet_id debe ser un número positivo'),
  appointment_date: z.string().trim().min(1, 'La fecha de la cita es obligatoria'),
  time_slot: z.string().trim().min(1, 'La hora de la cita es obligatoria'),
  reason: z.string().trim().min(1, 'El motivo es obligatorio').max(250),
  status: appointmentStatusEnum.optional().default('pending'),
});

export const updateAppointmentSchema = z.object({
  pet_id: z.coerce.number().int().positive().optional(),
  vet_id: z.coerce.number().int().positive().optional(),
  appointment_date: z.string().trim().min(1).optional(),
  time_slot: z.string().trim().min(1).optional(),
  reason: z.string().trim().min(1).max(250).optional(),
  status: appointmentStatusEnum.optional(),
});

export const updateAppointmentStatusSchema = z.object({
  status: appointmentStatusEnum,
});