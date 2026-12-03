import { randomInt } from 'node:crypto';

// Sin caracteres que se confunden al leer (0/O, 1/l/I).
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';

export const generateRandomPassword = (length = 12) =>
  Array.from({ length }, () => CHARS[randomInt(CHARS.length)]).join('');
