import { getCached, setCached, clearCache } from '../utils/cache.js';

// Responde desde Redis si la consulta ya está guardada; si no, guarda la respuesta del controlador.
// Debe ir después de verifyToken y requireRole para que la autorización se evalúe siempre.
export const cacheResponse = (namespace, ttlSeconds) => async (req, res, next) => {
  const cached = await getCached(namespace, req.originalUrl);

  if (cached) {
    res.set('X-Cache', 'HIT');
    return res.status(200).type('application/json').send(cached);
  }

  res.set('X-Cache', 'MISS');
  const sendJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode === 200) setCached(namespace, req.originalUrl, JSON.stringify(body), ttlSeconds);
    return sendJson(body);
  };

  next();
};

// Borra la caché de los namespaces indicados cuando la escritura termina bien.
export const invalidateCache = (...namespaces) => (req, res, next) => {
  res.on('finish', () => {
    if (res.statusCode < 400) clearCache(...namespaces);
  });
  next();
};
