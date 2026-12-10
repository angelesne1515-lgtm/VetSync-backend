import { rateLimit, MemoryStore } from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { redis, redisFirstAttempt, isRedisReady } from '../config/redis.js';

/**
 * Usa RedisStore cuando Redis está conectado y cae a MemoryStore sin ruido si Redis está caído.
 */
class ResilientRedisStore {
  constructor(prefix) {
    this.prefix = prefix;
    this.localKeys = false;
    this.memoryStore = new MemoryStore();
    this.redisStore = new RedisStore({
      prefix,
      sendCommand: (...args) => redis.call(...args),
    });
    this.options = null;
    this.redisReady = false;
    this.redisInitPromise = null;
  }

  async init(options) {
    this.options = options;
    this.memoryStore.init(options);
    await redisFirstAttempt;
    if (isRedisReady()) {
      await this.ensureRedisInit();
    }
  }

  async ensureRedisInit() {
    if (this.redisReady) return;
    if (!this.redisInitPromise) {
      this.redisInitPromise = this.redisStore
        .init(this.options)
        .then(() => {
          this.redisReady = true;
        })
        .catch((error) => {
          this.redisInitPromise = null;
          throw error;
        });
    }
    await this.redisInitPromise;
  }

  async callStore(method, key) {
    if (isRedisReady()) {
      try {
        await this.ensureRedisInit();
        return await this.redisStore[method](key);
      } catch {
        // Si Redis falla durante la petición, cae a MemoryStore para no tumbar ni spamear la API.
      }
    }
    return this.memoryStore[method](key);
  }

  get(key) {
    return this.callStore('get', key);
  }

  increment(key) {
    return this.callStore('increment', key);
  }

  decrement(key) {
    return this.callStore('decrement', key);
  }

  resetKey(key) {
    return this.callStore('resetKey', key);
  }
}

const buildLimiter = ({ name, windowMs, limit, message, ...options }) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    // Los contadores viven en Redis cuando está disponible y caen a memoria local si no lo está.
    store: new ResilientRedisStore(`rate-limit:${name}:`),
    // Si algún store falla, se deja pasar la petición en vez de tumbar la API.
    passOnStoreError: true,
    message: { ok: false, message },
    ...options,
  });

const MINUTE = 60 * 1000;

export const globalLimiter = buildLimiter({
  name: 'global',
  windowMs: MINUTE,
  limit: 100,
  message: 'Demasiadas peticiones. Intenta de nuevo en un minuto',
});

// Solo cuentan los intentos fallidos: frena la fuerza bruta sin molestar a quien inicia sesión bien.
export const loginLimiter = buildLimiter({
  name: 'login',
  windowMs: 15 * MINUTE,
  limit: 5,
  skipSuccessfulRequests: true,
  message: 'Demasiados intentos de inicio de sesión. Intenta de nuevo en 15 minutos',
});

export const forgotPasswordLimiter = buildLimiter({
  name: 'forgot-password',
  windowMs: 60 * MINUTE,
  limit: 3,
  message: 'Demasiadas solicitudes de recuperación. Intenta de nuevo en una hora',
});
