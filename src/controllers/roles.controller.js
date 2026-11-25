import { pool } from '../config/db.js';

export const getRoles = async (req, res) => {
  try {
    const query = `
      SELECT id, name, description, is_active
      FROM roles
      ORDER BY id ASC;
    `;

    const result = await pool.query(query);

    return res.status(200).json({
      ok: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Error al obtener roles:', error.message);
    return res.status(500).json({
      ok: false,
      message: 'Error interno al consultar los roles',
    });
  }
};