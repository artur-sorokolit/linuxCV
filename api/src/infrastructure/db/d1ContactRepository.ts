import type { ContactMessage, ContactRepository } from '../../ports/contactRepository';
import type { Database } from './createDb';
import { contacts } from './schema';

export class D1ContactRepository implements ContactRepository {
  constructor(private readonly db: Database) {}

  async save(message: ContactMessage): Promise<void> {
    await this.db.insert(contacts).values(message);
  }
}
