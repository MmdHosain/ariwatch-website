import { createHash, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'crypto';
import { withTransaction, type DbClient, type PrismaDb } from '../../domain/ports/Database';
import { OtpProvider } from '../../domain/providers/OtpProvider';
import { User, UserRole } from '../../domain/entities/User';
import { HttpError } from '../errors';
import { digits, mobileNumber } from '../validation';
import { configuredAdminMobiles } from '../auth/adminMobiles';
import { verifyAdminPassword } from '../auth/adminPassword';
import { createPasswordHash, hashPassword } from '../auth/password';
import { AGENT_KEY_REGEX } from './AgentKeyService';

export const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
const otpHash = (code: string, salt: string) => scryptSync(code, salt, 32).toString('hex');

function validatePassword(value: unknown): string {
  if (typeof value !== 'string' || value.length < 6 || value.length > 128) {
    throw new HttpError(400, 'Password must be between 6 and 128 characters');
  }
  return value;
}

export class AuthService {
  constructor(private provider: OtpProvider, private db: PrismaDb) {}

  async checkMobile(mobileValue: unknown): Promise<{ exists: boolean; isAdmin: boolean; smsEnabled: boolean }> {
    const mobile = mobileNumber(mobileValue);
    const smsEnabled = Boolean(process.env.OTP_PROVIDER_URL?.trim());
    const admins = configuredAdminMobiles();
    if (admins.includes(mobile)) {
      return { exists: true, isAdmin: true, smsEnabled };
    }
    const user = await this.db.user.findUnique({ where: { mobile }, select: { passwordHash: true } });
    return { exists: Boolean(user?.passwordHash), isAdmin: false, smsEnabled };
  }

  private async issueSession(tx: DbClient, row: { id: string; mobile: string; role: string }) {
    const user = new User(row.id, row.mobile, row.role as UserRole);
    const token = randomBytes(32).toString('base64url');
    await tx.session.create({
      data: { tokenHash: tokenHash(token), userId: user.id, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60_000) },
    });
    return { user, token };
  }

  async requestOtp(value: unknown): Promise<{ success: true; devOtp?: string }> {
    const mobile = mobileNumber(value);
    const code = randomInt(100000, 1000000).toString();
    const salt = randomBytes(16).toString('hex');
    await withTransaction(this.db, async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`otp:${mobile}`}))`;
      const current = await tx.otp.findUnique({ where: { mobile }, select: { requestedAt: true } });
      if (current && Date.now() - current.requestedAt.getTime() < 60_000) throw new HttpError(429, 'Please wait 60 seconds before requesting another code');
      if (!await this.provider.sendOtp(mobile, code)) throw new HttpError(503, 'SMS delivery is unavailable');
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 5 * 60_000);
      const hash = otpHash(code, salt);
      await tx.otp.upsert({
        where: { mobile },
        create: { mobile, code: '', codeHash: hash, salt, expiresAt, attempts: 0, requestedAt: now },
        update: { code: '', codeHash: hash, salt, expiresAt, attempts: 0, requestedAt: now },
      });
    });
    return process.env.NODE_ENV === 'production' ? { success: true } : { success: true, devOtp: code };
  }

  async verifyOtp(value: unknown, rawCode: unknown): Promise<{ success: true; user: User; token: string }> {
    const mobile = mobileNumber(value);
    if (typeof rawCode !== 'string' || !/^\d{6}$/.test(digits(rawCode.trim()))) throw new HttpError(400, 'Enter the six-digit verification code');
    const code = digits(rawCode.trim());
    const outcome = await withTransaction(this.db, async tx => {
      const result = await tx.$queryRaw<any[]>`SELECT * FROM otps WHERE mobile=${mobile} FOR UPDATE`;
      const otp = result[0];
      if (!otp?.code_hash || !otp.salt || new Date(otp.expires_at).getTime() <= Date.now()) return { error: new HttpError(400, 'Code is expired or unavailable; request a new code') };
      if (otp.attempts >= 5) return { error: new HttpError(429, 'Too many attempts; request a new code') };
      const expected = Buffer.from(otp.code_hash, 'hex');
      const submitted = Buffer.from(otpHash(code, otp.salt), 'hex');
      if (expected.length !== submitted.length || !timingSafeEqual(expected, submitted)) {
        await tx.otp.update({ where: { mobile }, data: { attempts: { increment: 1 } } });
        return { error: new HttpError(400, 'Invalid verification code') };
      }
      await tx.otp.delete({ where: { mobile } });
      const role = configuredAdminMobiles().includes(mobile) ? 'admin' : 'user';
      const user = await tx.user.upsert({
        where: { mobile },
        create: { mobile, role },
        update: role === 'admin' ? { role: 'admin' } : {},
      });
      return this.issueSession(tx, user);
    });
    if ('error' in outcome) throw outcome.error;
    return { success: true, user: outcome.user, token: outcome.token };
  }

  async register(mobileValue: unknown, passwordValue: unknown): Promise<{ success: true; user: User; token: string }> {
    const mobile = mobileNumber(mobileValue);
    const { hash, salt } = createPasswordHash(validatePassword(passwordValue));
    const outcome = await withTransaction(this.db, async tx => {
      const existing = await tx.$queryRaw<{ password_hash: string | null }[]>`SELECT password_hash FROM users WHERE mobile=${mobile} FOR UPDATE`;
      if (existing.length && existing[0].password_hash) {
        return { error: new HttpError(409, 'An account with this mobile number already exists; please sign in') };
      }
      // Registration never grants an administrator role. Admin access is granted by a
      // verified SMS login, ADMIN_PASSWORD provisioning, or an existing stored role.
      const user = existing.length
        ? await tx.user.update({ where: { mobile }, data: { passwordHash: hash, passwordSalt: salt } })
        : await tx.user.create({ data: { mobile, role: 'user', passwordHash: hash, passwordSalt: salt } });
      return this.issueSession(tx, user);
    });
    if ('error' in outcome) throw outcome.error;
    return { success: true, user: outcome.user, token: outcome.token };
  }

  async loginWithPassword(mobileValue: unknown, passwordValue: unknown): Promise<{ success: true; user: User; token: string }> {
    const mobile = mobileNumber(mobileValue);
    if (typeof passwordValue !== 'string' || !passwordValue.length) {
      throw new HttpError(400, 'Enter your password');
    }
    const outcome = await withTransaction(this.db, async tx => {
      const result = await tx.$queryRaw<any[]>`SELECT id, mobile, role, password_hash, password_salt FROM users WHERE mobile=${mobile} FOR UPDATE`;
      const row = result[0];
      if (!row?.password_hash || !row.password_salt) {
        return { error: new HttpError(401, 'Invalid mobile number or password') };
      }
      const expected = Buffer.from(row.password_hash, 'hex');
      const submitted = Buffer.from(hashPassword(passwordValue, row.password_salt), 'hex');
      if (expected.length !== submitted.length || !timingSafeEqual(expected, submitted)) {
        return { error: new HttpError(401, 'Invalid mobile number or password') };
      }
      return this.issueSession(tx, row);
    });
    if ('error' in outcome) throw outcome.error;
    return { success: true, user: outcome.user, token: outcome.token };
  }

  // Administrator password login uses a server-side secret. The mobile must also be listed
  // in ADMIN_MOBILES, so a leaked password alone cannot sign in from an arbitrary account.
  async loginAdmin(mobileValue: unknown, passwordValue: unknown): Promise<{ success: true; user: User; token: string }> {
    const password = verifyAdminPassword(passwordValue);
    const mobile = mobileNumber(mobileValue);
    if (!configuredAdminMobiles().includes(mobile)) throw new HttpError(401, 'Invalid administrator credentials');
    const { hash, salt } = createPasswordHash(password);
    const outcome = await withTransaction(this.db, async tx => {
      const user = await tx.user.upsert({
        where: { mobile },
        create: { mobile, role: 'admin', passwordHash: hash, passwordSalt: salt },
        update: { role: 'admin', passwordHash: hash, passwordSalt: salt },
      });
      return this.issueSession(tx, { ...user, role: 'admin' });
    });
    return { success: true, user: outcome.user, token: outcome.token };
  }

  async authenticate(token: string): Promise<User> {
    if (token.startsWith('aw_agent_')) {
      if (!AGENT_KEY_REGEX.test(token)) throw new HttpError(401, 'Invalid agent API key');
      const key = await this.db.agentApiKey.findUnique({ where: { keyHash: tokenHash(token) } });
      if (!key || key.revokedAt || (key.expiresAt && key.expiresAt.getTime() <= Date.now()) || key.role !== 'staff_catalog') {
        throw new HttpError(401, 'Agent API key is invalid, expired, or revoked');
      }
      if (!key.lastUsedAt || Date.now() - key.lastUsedAt.getTime() > 60_000) {
        await this.db.agentApiKey.update({ where: { id: key.id }, data: { lastUsedAt: new Date() } }).catch(() => undefined);
      }
      return new User(key.createdById, `agent:${key.name}`, 'staff_catalog');
    }
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new HttpError(401, 'Sign in to continue');
    const session = await this.db.session.findFirst({
      where: { tokenHash: tokenHash(token), expiresAt: { gt: new Date() } },
      include: { user: { select: { id: true, mobile: true, role: true } } },
    });
    if (!session) throw new HttpError(401, 'Session expired; sign in again');
    return new User(session.user.id, session.user.mobile, session.user.role as UserRole);
  }

  async logout(token: string): Promise<void> {
    await this.db.session.deleteMany({ where: { tokenHash: tokenHash(token) } });
  }
}
