import { desc, eq } from 'drizzle-orm';
import type {
  ContactEntry,
  ContactInbox,
  ContactMessage,
  ContactRepository,
  DeliveryOutcome,
  StoredContact,
} from '../../ports/contactRepository';
import type { Database } from './createDb';
import { contacts } from './schema';

const INBOX_SIZE = 200;

const storedColumns = {
  id: contacts.id,
  name: contacts.name,
  email: contacts.email,
  subject: contacts.subject,
  message: contacts.message,
};

export class D1ContactRepository implements ContactRepository, ContactInbox {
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

  list(): Promise<ContactEntry[]> {
    return this.db
      .select({
        ...storedColumns,
        createdAt: contacts.createdAt,
        deliveryStatus: contacts.deliveryStatus,
        deliveryError: contacts.deliveryError,
      })
      .from(contacts)
      .orderBy(desc(contacts.id))
      .limit(INBOX_SIZE);
  }

  find(id: number): Promise<StoredContact | undefined> {
    return this.db.select(storedColumns).from(contacts).where(eq(contacts.id, id)).get();
  }
}
