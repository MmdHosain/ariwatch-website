import { createHash, timingSafeEqual } from 'crypto';
import { HttpError } from '../errors';

function configuredAdminPassword(): string | null {
  const value = (process.env.ADMIN_PASSWORD ?? '').trim();
  return value || null;
}

// The administrator password is supplied by the server environment, never by source code.
export function verifyAdminPassword(value: unknown): string {
  const configured = configuredAdminPassword();
  if (!configured) throw new HttpError(503, 'Administrator password login is not configured');
  if (configured.length < 12) throw new HttpError(503, 'ADMIN_PASSWORD must be at least 12 characters');
  if (typeof value !== 'string' || !value.length) throw new HttpError(401, 'Invalid administrator credentials');
  const expected = createHash('sha256').update(configured).digest();
  const submitted = createHash('sha256').update(value).digest();
  if (!timingSafeEqual(expected, submitted)) throw new HttpError(401, 'Invalid administrator credentials');
  return configured;
}
