import { createHash } from 'node:crypto';
import { redis } from '../config/redis.js';

const keyOf = (token) => `blacklist:${createHash('sha256').update(token).digest('hex')}`;

// Guarda el token revocado solo hasta su fecha de expiración (exp viene en segundos).
export const revokeToken = async (token, exp) => {
  const ttl = exp - Math.floor(Date.now() / 1000);
  if (ttl > 0) await redis.set(keyOf(token), '1', 'EX', ttl);
};

export const isTokenRevoked = async (token) => {
  try {
    return (await redis.exists(keyOf(token))) === 1;
  } catch {
    return false;
  }
};
