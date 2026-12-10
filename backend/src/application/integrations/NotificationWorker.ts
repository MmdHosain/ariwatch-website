import { withTransaction, type DbClient } from '../../domain/ports/Database';
import { IntegrationProviders, NotificationEvent } from '../../domain/integrations/IntegrationPorts';

export class NotificationWorker {
  private running = false;
  constructor(private db: DbClient, private provider: IntegrationProviders['notifications']) {}

  async run(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const kinds = ['order_status_sms', 'restock_sms', 'new_order_telegram', 'telegram_reply'].filter(kind => this.provider.configured(kind));
      if (!kinds.length) return;
      const events = await withTransaction(this.db, async tx => {
        const result = await tx.$queryRaw<any[]>`
          SELECT * FROM notification_outbox WHERE kind=ANY(${kinds}::text[])
          AND status IN ('pending','failed','processing') AND attempts<8 AND next_attempt_at<=NOW()
          ORDER BY created_at LIMIT 5 FOR UPDATE SKIP LOCKED`;
        const nextAttemptAt = new Date(Date.now() + 30 * 60_000);
        for (const row of result) {
          await tx.notificationOutbox.update({
            where: { id: row.id },
            data: { status: 'processing', attempts: { increment: 1 }, nextAttemptAt },
          });
        }
        return result;
      });
      for (const row of events) {
        const event: NotificationEvent = { id: row.id, kind: row.kind, recipient: row.recipient, payload: row.payload };
        try {
          await this.provider.send(event);
          await this.db.notificationOutbox.update({
            where: { id: row.id },
            data: { status: 'sent', sentAt: new Date(), lastError: null },
          });
        } catch {
          // Provider response bodies and credentials must never enter operator logs.
          const backoffMinutes = Math.min(60, 2 ** Number(row.attempts));
          await this.db.notificationOutbox.update({
            where: { id: row.id },
            data: {
              status: 'failed',
              lastError: 'Delivery failed; check provider configuration',
              nextAttemptAt: new Date(Date.now() + backoffMinutes * 60_000),
            },
          });
        }
      }
    } finally { this.running = false; }
  }
}
