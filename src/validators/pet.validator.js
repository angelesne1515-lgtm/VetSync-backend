import { z } from 'zod';
import { dateString } from './common.validator.js';

export const createPetSchema = z.object({
  owner_id: z.coerce.number().int().positive('El owner_id debe ser un número positivo'),
  name: z.string().trim().min(1, 'El nombre de la mascota es obligatorio').max(50),
  species: z.string().trim().min(1, 'La especie es obligatoria').max(50),
  breed: z.string().trim().max(50).optional().nullable(),
  birth_date: dateString.optional().nullable(),
  weight: z.coerce
    .number()
    .positive('El peso debe ser mayor a 0')
    .max(999.99, 'El peso no puede superar 999.99')
    .optional()
    .nullable(),
  gender: z.enum(['male', 'female'], { message: 'gender debe ser male o female' }),
  is_exotic: z.boolean().optional(),
});

export const updatePetSchema = createPetSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar',
  });
