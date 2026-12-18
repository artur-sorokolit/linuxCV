import type { ContactFormRequest } from '../validation/contact.schema';

export interface ContactMessage extends ContactFormRequest {
  ipHash: string;
  limitPerHour: number;
}

export interface ContactRepository {
  saveWithinLimit(message: ContactMessage): Promise<boolean>;
}
