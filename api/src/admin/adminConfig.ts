import { z } from 'zod';
import type { AdminBindings } from './adminEnv';

const emailList = z
  .string()
  .transform((list) => list.split(',').map((email) => email.trim().toLowerCase()))
  .pipe(z.array(z.email()));

const adminConfigSchema = z.object({
  ACCESS_TEAM_DOMAIN: z.hostname().endsWith('.cloudflareaccess.com'),
  ACCESS_AUD: z.string().min(1),
  ADMIN_EMAIL: z.email(),
  ADMIN_GUEST_EMAILS: emailList.optional(),
  CONTACT_FROM: z.email(),
  CONTACT_TO: z.email(),
});

export interface AdminConfig {
  accessTeamDomain: string;
  accessAudience: string;
  allowedEmails: string[];
  contactFrom: string;
  contactTo: string;
}

export const loadAdminConfig = (env: AdminBindings): AdminConfig => {
  const parsed = adminConfigSchema.safeParse(env);
  if (!parsed.success) {
    throw new Error(`Invalid admin configuration: ${z.prettifyError(parsed.error)}`);
  }
  return {
    accessTeamDomain: parsed.data.ACCESS_TEAM_DOMAIN,
    accessAudience: parsed.data.ACCESS_AUD,
    allowedEmails: [
      parsed.data.ADMIN_EMAIL.toLowerCase(),
      ...(parsed.data.ADMIN_GUEST_EMAILS ?? []),
    ],
    contactFrom: parsed.data.CONTACT_FROM,
    contactTo: parsed.data.CONTACT_TO,
  };
};
