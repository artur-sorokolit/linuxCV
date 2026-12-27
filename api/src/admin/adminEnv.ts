import type { EmailSender } from '../infrastructure/mail/cloudflareMailer';

export interface AdminBindings {
  DB: D1Database;
  EMAIL: EmailSender;
  CONTACT_FROM: string;
  CONTACT_TO: string;
  ACCESS_TEAM_DOMAIN: string;
  ACCESS_AUD: string;
  ADMIN_EMAIL: string;
  ADMIN_GUEST_EMAILS?: string;
}

export interface AdminEnv {
  Bindings: AdminBindings;
  Variables: { signedInEmail: string };
}
