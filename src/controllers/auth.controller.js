import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        ok: false,
        message: 'Debes enviar correo y contraseña',
      });
    }

    const query = `
      SELECT u.id, u.first_name, u.last_name, u.email, u.password, u.status, r.name AS role
      FROM users u
      LEFT JOIN roles r ON u.roles_id = r.id
      WHERE u.email = $1
      LIMIT 1;
    `;

    const result = await pool.query(query, [email.trim().toLowerCase()]);

    if (result.rowCount === 0) {
      return res.status(401).json({
        ok: false,
        message: 'Credenciales inválidas',
      });
    }

    const user = result.rows[0];
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        ok: false,
        message: 'Credenciales inválidas',
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role || 'admin',
      },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    return res.status(200).json({
      ok: true,
      message: 'Inicio de sesión exitoso',
      token,
      user: {
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Error en login:', error.message);
    return res.status(500).json({
      ok: false,
      message: 'Error interno al iniciar sesión',
    });
  }
};