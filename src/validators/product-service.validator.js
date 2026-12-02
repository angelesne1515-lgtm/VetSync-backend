import { z } from 'zod';

export const itemTypeEnum = z.enum(['service', 'medication', 'supply']);

export const createProductServiceSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(100),
  item_type: itemTypeEnum,
  stock: z.coerce.number().int().min(0, 'El stock no puede ser negativo').default(0),
  unit_price_usd: z.coerce
    .number()
    .positive('El precio unitario en USD debe ser mayor a 0'),
});

export const updateProductServiceSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    item_type: itemTypeEnum.optional(),
    stock: z.coerce.number().int().min(0, 'El stock no puede ser negativo').optional(),
    unit_price_usd: z.coerce
      .number()
      .positive('El precio unitario en USD debe ser mayor a 0')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar',
  });

export const productsServicesQuerySchema = z.object({
  item_type: itemTypeEnum.optional(),
});
