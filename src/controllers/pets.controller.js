import { pool } from '../config/db.js';

const allowedPetFields = ['owner_id', 'name', 'species', 'breed', 'age', 'notes'];

export const getPets = async (req, res) => {
  try {
    const query = `
      SELECT
        p.*,
        o.first_name || ' ' || o.last_name AS owner_name
      FROM pets p
      LEFT JOIN owners o ON p.owner_id = o.id
      ORDER BY p.id ASC;
    `;
    const result = await pool.query(query);

    res.status(200).json({
      ok: true,
      count: result.rowCount,
      data: result.rows,
    });
  } catch (error) {
    console.error('Error al obtener mascotas:', error.message);
    res.status(500).json({
      ok: false,
      message: 'Error interno al consultar las mascotas',
    });
  }
};

export const getPetById = async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT
        p.*,
        o.first_name || ' ' || o.last_name AS owner_name
      FROM pets p
      LEFT JOIN owners o ON p.owner_id = o.id
      WHERE p.id = $1;
    `;
    const result = await pool.query(query, [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({
        ok: false,
        message: 'Mascota no encontrada',
      });
    }

    res.status(200).json({
      ok: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error al obtener mascota por ID:', error.message);
    res.status(500).json({
      ok: false,
      message: 'Error interno al consultar la mascota',
    });
  }
};

export const createPet = async (req, res) => {
  try {
    const { owner_id, name, species, breed = null, age = null, notes = null } = req.body;

    const query = `
      INSERT INTO pets (owner_id, name, species, breed, age, notes)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *;
    `;
    const result = await pool.query(query, [owner_id, name, species, breed, age, notes]);

    res.status(201).json({
      ok: true,
      message: 'Mascota registrada correctamente',
      data: result.rows[0],
    });
  } catch (error) {
    if (error.code === '23503') {
      return res.status(400).json({
        ok: false,
        message: 'El dueño (owner_id) especificado no existe',
      });
    }

    console.error('Error al crear mascota:', error.message);
    res.status(500).json({
      ok: false,
      message: 'Error interno al registrar la mascota',
    });
  }
};

export const updatePet = async (req, res) => {
  try {
    const { id } = req.params;
    const fields = Object.keys(req.body).filter((key) => allowedPetFields.includes(key));

    if (fields.length === 0) {
      return res.status(400).json({
        ok: false,
        message: 'Debes enviar al menos un campo válido para actualizar',
      });
    }

    const setClause = fields.map((key, index) => `${key} = $${index + 1}`).join(', ');
    const values = [...fields.map((key) => req.body[key]), id];

    const query = `
      UPDATE pets
      SET ${setClause}
      WHERE id = $${fields.length + 1}
      RETURNING *;
    `;
    const result = await pool.query(query, values);

    if (result.rowCount === 0) {
      return res.status(404).json({
        ok: false,
        message: 'Mascota no encontrada',
      });
    }

    res.status(200).json({
      ok: true,
      message: 'Mascota actualizada correctamente',
      data: result.rows[0],
    });
  } catch (error) {
    if (error.code === '23503') {
      return res.status(400).json({
        ok: false,
        message: 'El dueño (owner_id) especificado no existe',
      });
    }

    console.error('Error al actualizar mascota:', error.message);
    res.status(500).json({
      ok: false,
      message: 'Error interno al actualizar la mascota',
    });
  }
};

export const deletePet = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM pets WHERE id = $1 RETURNING *;', [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({
        ok: false,
        message: 'Mascota no encontrada',
      });
    }

    res.status(200).json({
      ok: true,
      message: 'Mascota eliminada correctamente',
      data: result.rows[0],
    });
  } catch (error) {
    if (error.code === '23503') {
      return res.status(409).json({
        ok: false,
        message: 'No se puede eliminar la mascota porque tiene citas registradas',
      });
    }

    console.error('Error al eliminar mascota:', error.message);
    res.status(500).json({
      ok: false,
      message: 'Error interno al eliminar la mascota',
    });
  }
};