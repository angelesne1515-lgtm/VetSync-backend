import { pool } from '../config/db.js';

// 1. Obtener todas las mascotas junto con el nombre de su dueño
export const getPets = async (req, res) => {
  try {
    const query = `
      SELECT 
        p.id,
        p.name,
        p.species,
        p.breed,
        p.birth_date,
        p.weight,
        p.gender,
        p.is_exotic,
        o.first_name || ' ' || o.last_name AS owner_name
      FROM pets p
      INNER JOIN owners o ON p.owner_id = o.id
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

// 2. Registrar una mascota nueva (los datos ya vienen validados por Zod)
export const createPet = async (req, res) => {
  try {
    const {
      owner_id,
      name,
      species,
      breed,
      birth_date,
      weight,
      gender,
      is_exotic,
    } = req.body;

    const query = `
      INSERT INTO pets (owner_id, name, species, breed, birth_date, weight, gender, is_exotic)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *;
    `;

    const values = [
      owner_id,
      name,
      species,
      breed,
      birth_date ?? null,
      weight ?? null,
      gender,
      is_exotic ?? false,
    ];

    const result = await pool.query(query, values);

    res.status(201).json({
      ok: true,
      message: 'Mascota registrada correctamente',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error al crear mascota:', error.message);
    res.status(500).json({
      ok: false,
      message: 'Error interno al registrar la mascota',
    });
  }
};