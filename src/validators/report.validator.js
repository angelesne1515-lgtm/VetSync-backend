import { z } from 'zod';
import { dateString } from './common.validator.js';

export const topServicesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const incomeQuerySchema = z.object({
  from: dateString.optional(),
  to: dateString.optional(),
});

export const pendingVaccinationsQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30),
  include_future: z.enum(['true', 'false']).default('false'),
});
