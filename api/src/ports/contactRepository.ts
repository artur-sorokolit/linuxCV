import type { ContactFormRequest } from '../validation/contact.schema';

export interface ContactMessage extends ContactFormRequest {
  ipHash: string;
}

export interface ContactRepository {
  save(message: ContactMessage): Promise<void>;
}
