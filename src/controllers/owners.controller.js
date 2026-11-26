import { pool } from '../config/db.js'; // revisa si tu pool está en otra ruta, como ../db.js

export const getOwners = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM owners ORDER BY id DESC');
    return res.status(200).json(result.rows);
  } catch (error) {
    console.error('Error al obtener propietarios:', error);
    return res.status(500).json({ message: 'Error interno al obtener propietarios' });
  }
};

export const createOwner = async (req, res) => {
  try {
    const { first_name, last_name, phone, email, address } = req.body;

    const result = await pool.query(
      `INSERT INTO owners (first_name, last_name, phone, email, address)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [first_name, last_name, phone, email ?? null, address ?? null]
    );

    return res.status(201).json({
      message: 'Propietario registrado correctamente',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error al crear propietario:', error);
    return res.status(500).json({ message: 'Error interno al registrar propietario' });
  }
};