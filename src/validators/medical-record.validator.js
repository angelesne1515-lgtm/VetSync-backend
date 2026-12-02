import { z } from 'zod';
import { dateString } from './common.validator.js';

const optionalDate = dateString.nullable().optional();

export const createMedicalRecordSchema = z.object({
  appointment_id: z.coerce.number().int().positive('appointment_id debe ser un entero positivo'),
  diagnosis: z.string().trim().min(1, 'El diagnóstico es obligatorio'),
  treatment: z.string().trim().min(1, 'El tratamiento es obligatorio'),
  applied_vaccine: z.string().trim().max(100).nullable().optional(),
  booster_date: optionalDate,
});

export const updateMedicalRecordSchema = z
  .object({
    diagnosis: z.string().trim().min(1, 'El diagnóstico no puede estar vacío').optional(),
    treatment: z.string().trim().min(1, 'El tratamiento no puede estar vacío').optional(),
    applied_vaccine: z.string().trim().max(100).nullable().optional(),
    booster_date: optionalDate,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar',
  });

export const medicalRecordsQuerySchema = z.object({
  pet_id: z.coerce.number().int().positive().optional(),
  appointment_id: z.coerce.number().int().positive().optional(),
});
