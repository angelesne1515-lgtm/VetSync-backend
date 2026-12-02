import { z } from 'zod';

export const createOwnerSchema = z.object({
  first_name: z.string().trim().min(1, 'El nombre es obligatorio').max(100),
  last_name: z.string().trim().min(1, 'El apellido es obligatorio').max(100),
  dni: z.string().trim().min(1, 'El DNI es obligatorio').max(20),
  phone_number: z.string().trim().min(6, 'El teléfono es obligatorio').max(20),
  email: z.string().trim().toLowerCase().email('Correo electrónico inválido').max(100),
  address: z.string().trim().min(1, 'La dirección es obligatoria').max(250),
});

export const updateOwnerSchema = createOwnerSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar',
  });
