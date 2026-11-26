import { z } from 'zod';

const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener formato YYYY-MM-DD')
  .nullable()
  .optional();

export const createMedicalRecordSchema = z.object({
  appointment_id: z.coerce.number().int().positive('appointment_id debe ser un entero positivo'),
  diagnosis: z.string().trim().min(1, 'El diagnóstico es obligatorio'),
  treatment: z.string().trim().min(1, 'El tratamiento es obligatorio'),
  applied_vaccine: z.string().trim().max(100).nullable().optional(),
  booster_date: dateStringSchema,
});

export const updateMedicalRecordSchema = z
  .object({
    diagnosis: z.string().trim().min(1, 'El diagnóstico no puede estar vacío').optional(),
    treatment: z.string().trim().min(1, 'El tratamiento no puede estar vacío').optional(),
    applied_vaccine: z.string().trim().max(100).nullable().optional(),
    booster_date: dateStringSchema,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar',
  });