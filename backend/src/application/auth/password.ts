import { randomBytes, scryptSync } from 'crypto';

export const hashPassword = (password: string, salt: string) => scryptSync(password, salt, 64).toString('hex');

export function createPasswordHash(password: string): { hash: string; salt: string } {
  const salt = randomBytes(16).toString('hex');
  return { hash: hashPassword(password, salt), salt };
}
