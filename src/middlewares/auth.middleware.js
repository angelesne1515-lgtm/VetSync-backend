import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({
      ok: false,
      message: 'Token no proporcionado o formato inválido',
    });
  }

  try {
    req.user = jwt.verify(authHeader.slice(7), env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({
      ok: false,
      message: 'Token inválido o expirado',
    });
  }
};

export const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      ok: false,
      message: 'No tienes permisos para realizar esta acción',
    });
  }

  next();
};

export const ALL_ROLES = ['master', 'admin', 'veterinarian', 'receptionist'];
