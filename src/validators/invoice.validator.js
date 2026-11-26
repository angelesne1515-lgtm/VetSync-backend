import { z } from 'zod';

export const currencyEnum = z.enum(['USD', 'VES', 'COP']);
export const paymentStatusEnum = z.enum(['unpaid', 'partially_paid', 'paid', 'void']);

export const invoiceItemSchema = z.object({
  item_id: z.coerce.number().int().positive('item_id debe ser un entero positivo'),
  quantity: z.coerce.number().int().positive('quantity debe ser al menos 1'),
});

export const createInvoiceSchema = z.object({
  owner_id: z.coerce.number().int().positive('owner_id debe ser un entero positivo'),
  currency_rate_id: z.coerce
    .number()
    .int()
    .positive('currency_rate_id debe ser un entero positivo'),
  payment_currency: currencyEnum,
  payment_status: paymentStatusEnum.optional(),
  total_paid_currency: z.coerce
    .number()
    .min(0, 'total_paid_currency no puede ser negativo')
    .optional(),
  items: z
    .array(invoiceItemSchema)
    .min(1, 'La factura debe incluir al menos un producto o servicio'),
});

export const updateInvoiceStatusSchema = z.object({
  payment_status: paymentStatusEnum,
  total_paid_currency: z.coerce.number().min(0).optional(),
});