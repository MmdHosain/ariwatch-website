import { createHash, randomBytes } from 'crypto';
import type { PrismaDb } from '../../domain/ports/Database';
import { HttpError } from '../errors';
import { object, text, uuid } from '../validation';

export const AGENT_KEY_REGEX = /^aw_agent_[0-9a-f]{48}$/;
const hashKey = (token: string) => createHash('sha256').update(token).digest('hex');

export interface AgentKeySummary {
  id: string;
  name: string;
  keyPrefix: string;
  role: string;
  lastUsedAt: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

function mapKey(row: any): AgentKeySummary {
  return {
    id: row.id,
    name: row.name,
    keyPrefix: row.keyPrefix,
    role: row.role,
    lastUsedAt: row.lastUsedAt ? new Date(row.lastUsedAt).toISOString() : null,
    expiresAt: row.expiresAt ? new Date(row.expiresAt).toISOString() : null,
    revokedAt: row.revokedAt ? new Date(row.revokedAt).toISOString() : null,
    createdAt: new Date(row.createdAt).toISOString(),
  };
}

export class AgentKeyService {
  constructor(private db: PrismaDb) {}

  async list(): Promise<AgentKeySummary[]> {
    const rows = await this.db.agentApiKey.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
    return rows.map(mapKey);
  }

  async create(createdById: string, body: unknown): Promise<{ key: AgentKeySummary; token: string }> {
    const input = object(body);
    const name = text(input.name, 'Key name', 100, 2);
    let expiresAt: Date | null = null;
    if (input.expiresInDays !== undefined && input.expiresInDays !== null && input.expiresInDays !== '') {
      const days = input.expiresInDays;
      if (typeof days !== 'number' || !Number.isSafeInteger(days) || days < 1 || days > 365) {
        throw new HttpError(400, 'Expiration days must be an integer from 1 to 365');
      }
      expiresAt = new Date(Date.now() + days * 86_400_000);
    }
    const activeCount = await this.db.agentApiKey.count({ where: { revokedAt: null } });
    if (activeCount >= 20) {
      throw new HttpError(409, 'Maximum of 20 active agent keys reached; revoke an unused key first');
    }
    const token = `aw_agent_${randomBytes(24).toString('hex')}`;
    const created = await this.db.agentApiKey.create({
      data: {
        name,
        keyPrefix: token.slice(0, 16),
        keyHash: hashKey(token),
        role: 'staff_catalog',
        createdById,
        expiresAt,
      },
    });
    return { key: mapKey(created), token };
  }

  async revoke(rawId: unknown): Promise<AgentKeySummary> {
    const id = uuid(rawId, 'Agent key ID');
    const existing = await this.db.agentApiKey.findUnique({ where: { id } });
    if (!existing) throw new HttpError(404, 'Agent key not found');
    if (existing.revokedAt) return mapKey(existing);
    const updated = await this.db.agentApiKey.update({ where: { id }, data: { revokedAt: new Date() } });
    return mapKey(updated);
  }
}
