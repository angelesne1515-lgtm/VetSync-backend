import { z } from 'zod';

export const createOwnerSchema = z.object({
  first_name: z.string().trim().min(1, 'El nombre es obligatorio').max(80),
  last_name: z.string().trim().min(1, 'El apellido es obligatorio').max(80),
  phone_number: z.string().trim().min(6, 'El teléfono es obligatorio').max(25),
  email: z.string().trim().email('Correo electrónico inválido').optional().nullable(),
  address: z.string().trim().max(200).optional().nullable(),
});

export const updateOwnerSchema = createOwnerSchema.partial();