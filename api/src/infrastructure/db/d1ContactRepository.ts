import { sql } from 'drizzle-orm';
import type { ContactMessage, ContactRepository } from '../../ports/contactRepository';
import type { Database } from './createDb';

export class D1ContactRepository implements ContactRepository {
  constructor(private readonly db: Database) {}

  async saveWithinLimit(message: ContactMessage): Promise<boolean> {
    const result = await this.db.run(sql`
      INSERT INTO contacts (name, email, message, ip_hash)
      SELECT ${message.name}, ${message.email}, ${message.message}, ${message.ipHash}
      WHERE (
        SELECT COUNT(*) FROM contacts
        WHERE ip_hash = ${message.ipHash}
          AND created_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 hour')
      ) < ${message.limitPerHour}
    `);
    return result.meta.changes === 1;
  }
}
