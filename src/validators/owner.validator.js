import { z } from 'zod';

export const createOwnerSchema = z.object({
  first_name: z.string().trim().min(1, 'El nombre es obligatorio').max(100),
  last_name: z.string().trim().min(1, 'El apellido es obligatorio').max(100),
  dni: z.string().trim().min(1, 'El DNI es obligatorio').max(20),
  phone_number: z.string().trim().min(6, 'El teléfono es obligatorio').max(20),
  email: z.string().trim().email('Correo electrónico inválido').max(100).optional().nullable(),
  address: z.string().trim().max(250).optional().nullable(),
});

export const updateOwnerSchema = createOwnerSchema.partial();