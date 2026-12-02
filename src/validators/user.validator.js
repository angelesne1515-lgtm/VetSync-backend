import { z } from 'zod';

export const userStatusEnum = z.enum(['active', 'inactive', 'blocked', 'suspended']);

const password = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .max(72, 'La contraseña no puede superar 72 caracteres');

export const createUserSchema = z.object({
  roles_id: z.coerce.number().int().positive('roles_id debe ser un entero positivo'),
  first_name: z.string().trim().min(1, 'El nombre es obligatorio').max(100),
  last_name: z.string().trim().min(1, 'El apellido es obligatorio').max(100),
  email: z.string().trim().toLowerCase().email('Correo electrónico inválido').max(100),
  password,
  phone_number: z.string().trim().min(6).max(20).optional().nullable(),
  status: userStatusEnum.optional(),
});

export const updateUserSchema = createUserSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar',
  });
