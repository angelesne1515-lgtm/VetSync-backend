import { z } from 'zod';

export const createPetSchema = z.object({
  owner_id: z.coerce.number().int().positive('El owner_id debe ser un número positivo'),
  name: z.string().trim().min(1, 'El nombre de la mascota es obligatorio').max(80),
  species: z.string().trim().min(1, 'La especie es obligatoria').max(50),
  breed: z.string().trim().max(80).optional().nullable(),
  age: z.coerce.number().int().min(0, 'La edad no puede ser negativa').optional().nullable(),
  notes: z.string().trim().max(300).optional().nullable(),
});

export const updatePetSchema = createPetSchema.partial();