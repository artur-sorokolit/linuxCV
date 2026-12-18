import { z } from 'zod';

const envSchema = z.object({
  CONTRACT_BASE_URL: z.url().transform((url) => url.replace(/\/+$/, '')),
  CONTRACT_ORIGIN: z.url().default('https://artur-sorokolit.uk'),
  CONTRACT_LIVE_CHAT: z
    .enum(['0', '1'])
    .default('0')
    .transform((flag) => flag === '1'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  throw new Error(`Invalid contract suite configuration: ${z.prettifyError(parsed.error)}`);
}

const localHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

export const env = {
  baseUrl: parsed.data.CONTRACT_BASE_URL,
  localTarget: localHosts.has(new URL(parsed.data.CONTRACT_BASE_URL).hostname),
  origin: parsed.data.CONTRACT_ORIGIN,
  liveChat: parsed.data.CONTRACT_LIVE_CHAT,
};
