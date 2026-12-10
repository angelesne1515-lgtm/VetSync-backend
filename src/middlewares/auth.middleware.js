import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { isTokenRevoked } from '../utils/token-blacklist.js';

const readToken = (req, allowQuery) => {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) return authHeader.slice(7);
  // EventSource no permite enviar cabeceras, por eso SSE acepta ?token=
  if (allowQuery && typeof req.query.token === 'string') return req.query.token;
  return null;
};

const buildVerifier = (allowQuery) => async (req, res, next) => {
  const token = readToken(req, allowQuery);

  if (!token) {
    return res.status(401).json({
      ok: false,
      message: 'Token no proporcionado o formato inválido',
    });
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch {
    return res.status(401).json({
      ok: false,
      message: 'Token inválido o expirado',
    });
  }

  // Un token válido deja de servir si el usuario cerró sesión con él.
  if (await isTokenRevoked(token)) {
    return res.status(401).json({
      ok: false,
      message: 'La sesión fue cerrada. Inicia sesión de nuevo',
    });
  }

  req.user = payload;
  req.token = token;
  next();
};

export const verifyToken = buildVerifier(false);
export const verifyTokenForStream = buildVerifier(true);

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
