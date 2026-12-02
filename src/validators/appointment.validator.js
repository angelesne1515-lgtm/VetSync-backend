import { z } from 'zod';
import { dateString, timeString } from './common.validator.js';

const appointmentStatusEnum = z.enum(['pending', 'in_progress', 'completed', 'cancelled']);

export const createAppointmentSchema = z.object({
  pet_id: z.coerce.number().int().positive('El pet_id debe ser un número positivo'),
  vet_id: z.coerce.number().int().positive('El vet_id debe ser un número positivo'),
  appointment_date: dateString,
  time_slot: timeString,
  reason: z.string().trim().min(1, 'El motivo es obligatorio').max(250),
  status: appointmentStatusEnum.optional().default('pending'),
});

export const updateAppointmentSchema = z
  .object({
    pet_id: z.coerce.number().int().positive().optional(),
    vet_id: z.coerce.number().int().positive().optional(),
    appointment_date: dateString.optional(),
    time_slot: timeString.optional(),
    reason: z.string().trim().min(1).max(250).optional(),
    status: appointmentStatusEnum.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debes enviar al menos un campo válido para actualizar',
  });

export const updateAppointmentStatusSchema = z.object({
  status: appointmentStatusEnum,
});
