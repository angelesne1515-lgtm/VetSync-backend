import { pool } from '../config/db.js';

const allowedAppointmentFields = [
  'pet_id',
  'vet_id',
  'appointment_date',
  'time_slot',
  'reason',
  'status',
];

export const getAppointments = async (req, res) => {
  try {
    const query = `
      SELECT
        a.id,
        a.pet_id,
        a.vet_id,
        a.appointment_date,
        a.time_slot,
        a.reason,
        a.status,
        p.name AS pet_name,
        p.species,
        o.first_name || ' ' || o.last_name AS owner_name,
        u.first_name || ' ' || u.last_name AS vet_name
      FROM appointments a
      INNER JOIN pets p ON a.pet_id = p.id
      INNER JOIN owners o ON p.owner_id = o.id
      INNER JOIN users u ON a.vet_id = u.id
      ORDER BY a.appointment_date ASC, a.time_slot ASC;
    `;

    const result = await pool.query(query);

    res.status(200).json({
      ok: true,
      count: result.rowCount,
      data: result.rows,
    });
  } catch (error) {
    console.error('Error al obtener citas:', error.message);
    res.status(500).json({
      ok: false,
      message: 'Error interno al consultar las citas',
    });
  }
};

export const getAppointmentById = async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT
        a.id,
        a.pet_id,
        a.vet_id,
        a.appointment_date,
        a.time_slot,
        a.reason,
        a.status,
        p.name AS pet_name,
        p.species,
        o.first_name || ' ' || o.last_name AS owner_name,
        u.first_name || ' ' || u.last_name AS vet_name
      FROM appointments a
      INNER JOIN pets p ON a.pet_id = p.id
      INNER JOIN owners o ON p.owner_id = o.id
      INNER JOIN users u ON a.vet_id = u.id
      WHERE a.id = $1;
    `;

    const result = await pool.query(query, [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({
        ok: false,
        message: 'Cita no encontrada',
      });
    }

    res.status(200).json({
      ok: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error al obtener cita por ID:', error.message);
    res.status(500).json({
      ok: false,
      message: 'Error interno al consultar la cita',
    });
  }
};

export const createAppointment = async (req, res) => {
  try {
    const {
      pet_id,
      vet_id,
      appointment_date,
      time_slot,
      reason,
      status,
    } = req.body;

    const finalStatus = status ?? 'pending';

    if (finalStatus !== 'cancelled') {
      const conflictQuery = `
        SELECT id
        FROM appointments
        WHERE vet_id = $1
          AND appointment_date = $2
          AND time_slot = $3
          AND status <> 'cancelled';
      `;
      const conflict = await pool.query(conflictQuery, [vet_id, appointment_date, time_slot]);

      if (conflict.rowCount > 0) {
        return res.status(409).json({
          ok: false,
          message: 'El veterinario ya tiene una cita registrada en esa fecha y hora',
        });
      }
    }

    const insertQuery = `
      INSERT INTO appointments (pet_id, vet_id, appointment_date, time_slot, reason, status)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *;
    `;

    const result = await pool.query(insertQuery, [
      pet_id,
      vet_id,
      appointment_date,
      time_slot,
      reason,
      finalStatus,
    ]);

    res.status(201).json({
      ok: true,
      message: 'Cita registrada correctamente',
      data: result.rows[0],
    });
  } catch (error) {
    if (error.code === '23503') {
      return res.status(400).json({
        ok: false,
        message: 'La mascota (pet_id) o el veterinario (vet_id) especificado no existe',
      });
    }

    console.error('Error al crear cita:', error.message);
    res.status(500).json({
      ok: false,
      message: 'Error interno al registrar la cita',
    });
  }
};

export const updateAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const currentResult = await pool.query('SELECT * FROM appointments WHERE id = $1;', [id]);

    if (currentResult.rowCount === 0) {
      return res.status(404).json({
        ok: false,
        message: 'Cita no encontrada',
      });
    }

    const current = currentResult.rows[0];
    const fields = Object.keys(req.body).filter((key) => allowedAppointmentFields.includes(key));

    if (fields.length === 0) {
      return res.status(400).json({
        ok: false,
        message: 'Debes enviar al menos un campo válido para actualizar',
      });
    }

    const nextVetId = req.body.vet_id ?? current.vet_id;
    const nextDate = req.body.appointment_date ?? current.appointment_date;
    const nextTimeSlot = req.body.time_slot ?? current.time_slot;
    const nextStatus = req.body.status ?? current.status;

    if (nextStatus !== 'cancelled') {
      const conflictQuery = `
        SELECT id
        FROM appointments
        WHERE vet_id = $1
          AND appointment_date = $2
          AND time_slot = $3
          AND status <> 'cancelled'
          AND id <> $4;
      `;
      const conflict = await pool.query(conflictQuery, [nextVetId, nextDate, nextTimeSlot, id]);

      if (conflict.rowCount > 0) {
        return res.status(409).json({
          ok: false,
          message: 'El veterinario ya tiene otra cita en esa fecha y hora',
        });
      }
    }

    const setClause = fields.map((key, index) => `${key} = $${index + 1}`).join(', ');
    const values = [...fields.map((key) => req.body[key]), id];

    const query = `
      UPDATE appointments
      SET ${setClause}
      WHERE id = $${fields.length + 1}
      RETURNING *;
    `;

    const result = await pool.query(query, values);

    res.status(200).json({
      ok: true,
      message: 'Cita actualizada correctamente',
      data: result.rows[0],
    });
  } catch (error) {
    if (error.code === '23503') {
      return res.status(400).json({
        ok: false,
        message: 'La mascota (pet_id) o el veterinario (vet_id) especificado no existe',
      });
    }

    console.error('Error al actualizar cita:', error.message);
    res.status(500).json({
      ok: false,
      message: 'Error interno al actualizar la cita',
    });
  }
};

export const updateAppointmentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const currentResult = await pool.query('SELECT * FROM appointments WHERE id = $1;', [id]);

    if (currentResult.rowCount === 0) {
      return res.status(404).json({
        ok: false,
        message: 'Cita no encontrada',
      });
    }

    const current = currentResult.rows[0];

    if (status !== 'cancelled') {
      const conflictQuery = `
        SELECT id
        FROM appointments
        WHERE vet_id = $1
          AND appointment_date = $2
          AND time_slot = $3
          AND status <> 'cancelled'
          AND id <> $4;
      `;
      const conflict = await pool.query(conflictQuery, [
        current.vet_id,
        current.appointment_date,
        current.time_slot,
        id,
      ]);

      if (conflict.rowCount > 0) {
        return res.status(409).json({
          ok: false,
          message: 'Conflicto de horario: ya existe otra cita activa para ese veterinario',
        });
      }
    }

    const result = await pool.query(
      'UPDATE appointments SET status = $1 WHERE id = $2 RETURNING *;',
      [status, id]
    );

    res.status(200).json({
      ok: true,
      message: 'Estado de la cita actualizado correctamente',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error al actualizar estado de cita:', error.message);
    res.status(500).json({
      ok: false,
      message: 'Error interno al actualizar el estado de la cita',
    });
  }
};

export const deleteAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM appointments WHERE id = $1 RETURNING *;', [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({
        ok: false,
        message: 'Cita no encontrada',
      });
    }

    res.status(200).json({
      ok: true,
      message: 'Cita eliminada correctamente',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error al eliminar cita:', error.message);
    res.status(500).json({
      ok: false,
      message: 'Error interno al eliminar la cita',
    });
  }
};