import type { ContactFormRequest } from '../validation/contact.schema';

export interface ContactMessage extends ContactFormRequest {
  ipHash: string;
}

export interface StoredContact extends ContactFormRequest {
  id: number;
}

export type DeliveryOutcome = { status: 'sent'; error: null } | { status: 'failed'; error: string };

export interface ContactRepository {
  save(message: ContactMessage): Promise<number>;
  recordDelivery(id: number, outcome: DeliveryOutcome): Promise<void>;
}
