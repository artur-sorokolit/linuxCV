import { eq } from 'drizzle-orm';
import type {
  ContactMessage,
  ContactRepository,
  DeliveryOutcome,
} from '../../ports/contactRepository';
import type { Database } from './createDb';
import { contacts } from './schema';

export class D1ContactRepository implements ContactRepository {
  constructor(private readonly db: Database) {}

  async save(message: ContactMessage): Promise<number> {
    const [saved] = await this.db.insert(contacts).values(message).returning({ id: contacts.id });
    return saved.id;
  }

  async recordDelivery(id: number, { status, error }: DeliveryOutcome): Promise<void> {
    await this.db
      .update(contacts)
      .set({ deliveryStatus: status, deliveryError: error })
      .where(eq(contacts.id, id));
  }
}
