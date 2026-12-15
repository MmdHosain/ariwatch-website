import type { Prisma } from '@prisma/client';
import type { DbClient } from '../../domain/ports/Database';

export interface Notification { kind: string; recipient: string; payload: Record<string, unknown>; dedupeKey: string; }

export async function enqueueNotification(client: DbClient, notification: Notification): Promise<void> {
  await client.notificationOutbox.createMany({
    data: [{
      kind: notification.kind,
      recipient: notification.recipient,
      payload: notification.payload as Prisma.InputJsonValue,
      dedupeKey: notification.dedupeKey,
    }],
    skipDuplicates: true,
  });
}
