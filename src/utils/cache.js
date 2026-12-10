import { redis } from '../config/redis.js';

const keyOf = (namespace) => `cache:${namespace}`;

// Cada namespace es un hash de Redis: campo = URL de la petición, valor = respuesta JSON.
export const getCached = async (namespace, field) => {
  try {
    return await redis.hget(keyOf(namespace), field);
  } catch {
    return null;
  }
};

export const setCached = async (namespace, field, value, ttlSeconds) => {
  try {
    await redis.multi().hset(keyOf(namespace), field, value).expire(keyOf(namespace), ttlSeconds).exec();
  } catch {
    // Sin Redis simplemente no se guarda en caché.
  }
};

export const clearCache = async (...namespaces) => {
  try {
    await redis.del(...namespaces.map(keyOf));
  } catch {
    // Los datos en caché expiran solos por TTL.
  }
};
