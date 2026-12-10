import Redis from 'ioredis';
import { env } from './env.js';

// Cliente único de Redis para toda la app (caché, rate limit y tokens revocados).
export const redis = new Redis(env.REDIS_URL, {
  // Si Redis no está conectado, el comando falla al instante en vez de dejar la petición colgada.
  enableOfflineQueue: false,
  maxRetriesPerRequest: 1,
  retryStrategy: (times) => Math.min(times * 500, 5000),
});

let wasDown = false;

redis.on('ready', () => {
  wasDown = false;
  console.log('Redis conectado');
});

const formatRedisError = (error) =>
  error.message ||
  error.errors?.map((e) => e.message || e.code).filter(Boolean).join(', ') ||
  error.code ||
  'conexión fallida';

redis.on('error', (error) => {
  if (wasDown) return;
  wasDown = true;
  console.error(`Redis no disponible (${formatRedisError(error)}). La API sigue funcionando sin caché.`);
});

// Se resuelve cuando termina el primer intento de conexión, haya funcionado o no.
export const redisFirstAttempt = new Promise((resolve) => {
  redis.once('ready', resolve);
  redis.once('error', resolve);
});

export const isRedisReady = () => redis.status === 'ready';
