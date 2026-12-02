import { Prisma } from '@prisma/client';
import { HttpError } from '../utils/http-error.js';

export const notFound = (req, res) => {
  res.status(404).json({
    ok: false,
    message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
  });
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ ok: false, message: err.message });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, message: 'El cuerpo de la petición no es un JSON válido' });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const target = [].concat(err.meta?.target ?? []).join(', ');
      return res.status(409).json({
        ok: false,
        message: `Ya existe un registro con ese valor${target ? ` (${target})` : ''}`,
      });
    }
    if (err.code === 'P2003') {
      return res.status(409).json({
        ok: false,
        message: 'La operación no es posible porque el registro está relacionado con otros datos',
      });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({ ok: false, message: 'Registro no encontrado' });
    }
  }

  console.error(`Error en ${req.method} ${req.originalUrl}:`, err);
  res.status(500).json({ ok: false, message: 'Error interno del servidor' });
};
