import { z } from 'zod';

export const createPetSchema = z.object({
  owner_id: z.coerce.number().int().positive('El owner_id debe ser un número positivo'),

  name: z.string().trim().min(1, 'El nombre es obligatorio').max(50),

  species: z.string().trim().min(1, 'La especie es obligatoria').max(50),

  breed: z.string().trim().min(1, 'La raza es obligatoria').max(50),

  birth_date: z.string().optional().nullable(),

  weight: z.coerce.number().positive('El peso debe ser mayor a 0').max(999.99).optional().nullable(),
  
  gender: z.enum(['male', 'female'], {
    errorMap: () => ({ message: "El género debe ser 'male' o 'female'" }),
  }),
  is_exotic: z.boolean().optional().default(false),
});