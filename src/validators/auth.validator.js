import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo electrónico inválido'),
  password: z.string().min(1, 'La contraseña es obligatoria'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo electrónico inválido'),
});

export const updateProfileSchema = z
  .object({
    first_name: z.string().trim().min(1, 'El nombre es obligatorio').max(100),
    last_name: z.string().trim().min(1, 'El apellido es obligatorio').max(100),
    phone_number: z.string().trim().min(6).max(20).nullable(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar',
  });

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, 'La contraseña actual es obligatoria'),
    new_password: z
      .string()
      .min(8, 'La contraseña debe tener al menos 8 caracteres')
      .max(72, 'La contraseña no puede superar 72 caracteres'),
  })
  .refine((data) => data.current_password !== data.new_password, {
    path: ['new_password'],
    message: 'La nueva contraseña debe ser distinta a la actual',
  });
