import { z } from 'zod';
import type { WorkerEnv } from './appEnv';

const list = z.string().transform((value) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
);

const configSchema = z.object({
  CORS_ORIGINS: list.pipe(z.array(z.url()).min(1)),
  CONTACT_FROM: z.email(),
  CONTACT_TO: z.email(),
  IP_HASH_SALT: z.string().min(16),
  OPENROUTER_API_KEY: z.string().min(1).optional(),
  CHAT_RETENTION_DAYS: z.coerce.number().int().min(0).default(0),
});

export interface Config {
  corsOrigins: string[];
  contactFrom: string;
  contactTo: string;
  ipHashSalt: string;
  openrouterApiKey: string | undefined;
  chatRetentionDays: number;
}

export const loadConfig = (env: WorkerEnv): Config => {
  const parsed = configSchema.safeParse(env);
  if (!parsed.success) {
    throw new Error(`Invalid worker configuration: ${z.prettifyError(parsed.error)}`);
  }
  return {
    corsOrigins: parsed.data.CORS_ORIGINS,
    contactFrom: parsed.data.CONTACT_FROM,
    contactTo: parsed.data.CONTACT_TO,
    ipHashSalt: parsed.data.IP_HASH_SALT,
    openrouterApiKey: parsed.data.OPENROUTER_API_KEY,
    chatRetentionDays: parsed.data.CHAT_RETENTION_DAYS,
  };
};
