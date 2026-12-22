import type { ContactFormRequest } from '../validation/contact.schema';

export interface ContactMessage extends ContactFormRequest {
  ipHash: string;
}

export interface StoredContact extends Omit<ContactFormRequest, 'subject'> {
  id: number;
  subject?: string | null;
}

export type DeliveryOutcome = { status: 'sent'; error: null } | { status: 'failed'; error: string };

export interface ContactEntry extends StoredContact {
  createdAt: string;
  deliveryStatus: 'pending' | DeliveryOutcome['status'];
  deliveryError: string | null;
}

export interface ContactRepository {
  save(message: ContactMessage): Promise<number>;
  recordDelivery(id: number, outcome: DeliveryOutcome): Promise<void>;
}

export interface ContactInbox {
  list(): Promise<ContactEntry[]>;
  find(id: number): Promise<StoredContact | undefined>;
}
