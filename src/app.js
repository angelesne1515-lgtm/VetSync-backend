import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { z } from 'zod';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { isRedisReady } from './config/redis.js';
import { globalLimiter } from './middlewares/rate-limit.middleware.js';
import authRoutes from './routes/auth.routes.js';
import usersRoutes from './routes/users.routes.js';
import rolesRoutes from './routes/roles.routes.js';
import veterinariansRoutes from './routes/veterinarians.routes.js';
import ownersRoutes from './routes/owners.routes.js';
import petsRoutes from './routes/pets.routes.js';
import appointmentsRoutes from './routes/appointments.routes.js';
import medicalRecordsRoutes from './routes/medical-records.routes.js';
import productsServicesRoutes from './routes/products-services.routes.js';
import invoicesRoutes from './routes/invoices.routes.js';
import reportsRoutes from './routes/reports.routes.js';
import eventsRoutes from './routes/events.routes.js';
import { notFound, errorHandler } from './middlewares/error.middleware.js';

// Mensajes de validación de Zod en español.
z.config(z.locales.es());

const app = express();

const allowedOrigins = env.CORS_ORIGIN?.split(',').map((origin) => origin.trim()).filter(Boolean);

app.use(helmet());
app.use(cors({ origin: allowedOrigins?.length ? allowedOrigins : true }));
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '1mb' }));
app.use('/api', globalLimiter);

app.get('/api/health', async (req, res) => {
  const [row] = await prisma.$queryRaw`SELECT NOW() AS server_time, current_database() AS db_name`;
  res.status(200).json({
    ok: true,
    message: 'Conexión exitosa con la base de datos',
    data: row,
    redis: isRedisReady() ? 'conectado' : 'no disponible',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/roles', rolesRoutes);
app.use('/api/veterinarians', veterinariansRoutes);
app.use('/api/owners', ownersRoutes);
app.use('/api/pets', petsRoutes);
app.use('/api/appointments', appointmentsRoutes);
app.use('/api/medical-records', medicalRecordsRoutes);
app.use('/api/products-services', productsServicesRoutes);
app.use('/api/invoices', invoicesRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/events', eventsRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
