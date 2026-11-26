import { pool } from '../config/db.js';

export const getMedicalRecords = async (req, res) => {
  try {
    const { pet_id, appointment_id } = req.query;
    const conditions = [];
    const values = [];

    if (pet_id) {
      values.push(Number(pet_id));
      conditions.push(`a.pet_id = $${values.length}`);
    }

    if (appointment_id) {
      values.push(Number(appointment_id));
      conditions.push(`mr.appointment_id = $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await pool.query(
      `SELECT
         mr.id,
         mr.appointment_id,
         mr.diagnosis,
         mr.treatment,
         mr.applied_vaccine,
         mr.booster_date,
         mr.created_at,
         mr.updated_at,
         a.appointment_date,
         a.time_slot,
         a.status AS appointment_status,
         p.id AS pet_id,
         p.name AS pet_name,
         p.species,
         o.id AS owner_id,
         o.first_name AS owner_first_name,
         o.last_name AS owner_last_name
       FROM public.medical_records mr
       JOIN public.appointments a ON a.id = mr.appointment_id
       JOIN public.pets p ON p.id = a.pet_id
       JOIN public.owners o ON o.id = p.owner_id
       ${whereClause}
       ORDER BY mr.created_at DESC, mr.id DESC`,
      values
    );

    return res.status(200).json({ ok: true, data: rows });
  } catch (error) {
    console.error('Error al obtener expedientes médicos:', error);
    return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
  }
};

export const getMedicalRecordById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, message: 'ID de expediente inválido' });
    }

    const { rows } = await pool.query(
      `SELECT
         mr.*,
         a.pet_id,
         a.vet_id,
         a.appointment_date,
         a.time_slot,
         p.name AS pet_name
       FROM public.medical_records mr
       JOIN public.appointments a ON a.id = mr.appointment_id
       JOIN public.pets p ON p.id = a.pet_id
       WHERE mr.id = $1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Expediente médico no encontrado' });
    }

    return res.status(200).json({ ok: true, data: rows[0] });
  } catch (error) {
    console.error('Error al obtener expediente médico:', error);
    return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
  }
};

export const createMedicalRecord = async (req, res) => {
  try {
    const { appointment_id, diagnosis, treatment, applied_vaccine = null, booster_date = null } =
      req.validatedBody ?? req.body;

    const appointmentCheck = await pool.query(
      'SELECT id FROM public.appointments WHERE id = $1',
      [appointment_id]
    );

    if (appointmentCheck.rows.length === 0) {
      return res.status(404).json({ ok: false, message: 'La cita indicada no existe' });
    }

    const { rows } = await pool.query(
      `INSERT INTO public.medical_records
         (appointment_id, diagnosis, treatment, applied_vaccine, booster_date)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [appointment_id, diagnosis, treatment, applied_vaccine || null, booster_date || null]
    );

    return res.status(201).json({ ok: true, data: rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        ok: false,
        message: 'Ya existe un expediente médico registrado para esa cita',
      });
    }
    console.error('Error al crear expediente médico:', error);
    return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
  }
};

export const updateMedicalRecord = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, message: 'ID de expediente inválido' });
    }

    const body = req.validatedBody ?? req.body;
    const fields = [];
    const values = [];

    for (const key of ['diagnosis', 'treatment', 'applied_vaccine', 'booster_date']) {
      if (Object.prototype.hasOwnProperty.call(body, key)) {
        values.push(body[key] === '' ? null : body[key]);
        fields.push(`${key} = $${values.length}`);
      }
    }

    if (fields.length === 0) {
      return res.status(400).json({ ok: false, message: 'No hay campos para actualizar' });
    }

    values.push(id);

    const { rows } = await pool.query(
      `UPDATE public.medical_records
       SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
       WHERE id = $${values.length}
       RETURNING *`,
      values
    );

    if (rows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Expediente médico no encontrado' });
    }

    return res.status(200).json({ ok: true, data: rows[0] });
  } catch (error) {
    console.error('Error al actualizar expediente médico:', error);
    return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
  }
};

export const deleteMedicalRecord = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ ok: false, message: 'ID de expediente inválido' });
    }

    const { rows } = await pool.query(
      'DELETE FROM public.medical_records WHERE id = $1 RETURNING id',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ ok: false, message: 'Expediente médico no encontrado' });
    }

    return res.status(200).json({ ok: true, message: 'Expediente médico eliminado', id: rows[0].id });
  } catch (error) {
    console.error('Error al eliminar expediente médico:', error);
    return res.status(500).json({ ok: false, message: 'Error interno del servidor' });
  }
};