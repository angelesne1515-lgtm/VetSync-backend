import { pool } from '../config/db.js';

export const getOwners = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM owners ORDER BY id DESC');
    return res.status(200).json({
      ok: true,
      count: result.rowCount,
      data: result.rows,
    });
  } catch (error) {
    console.error('Error al obtener propietarios:', error);
    return res.status(500).json({
      ok: false,
      message: 'Error interno al obtener propietarios',
    });
  }
};

export const createOwner = async (req, res) => {
  try {
    const { first_name, last_name, dni, phone_number, email, address } = req.body;

    const result = await pool.query(
      `INSERT INTO owners (first_name, last_name, dni, phone_number, email, address)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [first_name, last_name, dni, phone_number, email ?? null, address ?? null]
    );

    return res.status(201).json({
      ok: true,
      message: 'Propietario registrado correctamente',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error al crear propietario:', error);

    if (error.code === '23505') {
      return res.status(409).json({
        ok: false,
        message: 'Ya existe un propietario con ese DNI',
      });
    }

    return res.status(500).json({
      ok: false,
      message: 'Error interno al registrar propietario',
    });
  }
};

export const updateOwner = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        ok: false,
        message: 'El ID del propietario debe ser un número entero válido',
      });
    }

    const { first_name, last_name, dni, phone_number, email, address } = req.body;

    const result = await pool.query(
      `UPDATE owners
       SET
         first_name   = COALESCE($1, first_name),
         last_name    = COALESCE($2, last_name),
         dni          = COALESCE($3, dni),
         phone_number = COALESCE($4, phone_number),
         email        = COALESCE($5, email),
         address      = COALESCE($6, address)
       WHERE id = $7
       RETURNING *`,
      [
        first_name ?? null,
        last_name ?? null,
        dni ?? null,
        phone_number ?? null,
        email ?? null,
        address ?? null,
        id,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        ok: false,
        message: 'Propietario no encontrado',
      });
    }

    return res.status(200).json({
      ok: true,
      message: 'Propietario actualizado correctamente',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error al actualizar propietario:', error);

    if (error.code === '23505') {
      return res.status(409).json({
        ok: false,
        message: 'Ya existe otro propietario con ese DNI',
      });
    }

    return res.status(500).json({
      ok: false,
      message: 'Error interno al actualizar propietario',
    });
  }
};

export const deleteOwner = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        ok: false,
        message: 'El ID del propietario debe ser un número entero válido',
      });
    }

    const result = await pool.query('DELETE FROM owners WHERE id = $1 RETURNING *', [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({
        ok: false,
        message: 'Propietario no encontrado',
      });
    }

    return res.status(200).json({
      ok: true,
      message: 'Propietario eliminado correctamente',
      data: result.rows[0],
    });
  } catch (error) {
    if (error.code === '23503') {
      return res.status(409).json({
        ok: false,
        message: 'No se puede eliminar el propietario porque tiene mascotas registradas',
      });
    }

    console.error('Error al eliminar propietario:', error);
    return res.status(500).json({
      ok: false,
      message: 'Error interno al eliminar propietario',
    });
  }
};