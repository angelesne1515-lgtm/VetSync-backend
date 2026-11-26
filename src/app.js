import express from 'express';
import { pool } from './config/db.js';
import petsRoutes from './routes/pets.routes.js';
import authRoutes from './routes/auth.routes.js';
import rolesRoutes from './routes/roles.routes.js';
import ownersRoutes from './routes/owners.routes.js';
import appointmentsRoutes from './routes/appointments.routes.js';
import medicalRecordsRoutes from './routes/medical-records.routes.js';
import productsServicesRoutes from './routes/products-services.routes.js';
import invoicesRoutes from './routes/invoices.routes.js';
import reportsRoutes from './routes/reports.routes.js';

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

app.get('/api/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW() AS server_time, current_database() AS db_name');
    res.status(200).json({
      ok: true,
      message: 'Conexión exitosa con Neon',
      data: result.rows[0],
    });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.use('/api/pets', petsRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/roles', rolesRoutes);
app.use('/api/owners', ownersRoutes);
app.use('/api/appointments', appointmentsRoutes);
app.use('/api/medical-records', medicalRecordsRoutes);
app.use('/api/products-services', productsServicesRoutes);
app.use('/api/invoices', invoicesRoutes);
app.use('/api/reports', reportsRoutes);

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});