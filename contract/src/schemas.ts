import { z } from 'zod';

export const errorEnvelope = (code?: string) =>
  z.object({
    success: z.literal(false),
    error: z.object({
      message: z.string().min(1),
      code: code === undefined ? z.string().min(1) : z.literal(code),
    }),
  });

export const healthOk = z.object({ status: z.literal('ok') });

export const chatModel = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  provider: z.string().min(1),
  contextLength: z.number().int().min(0),
});

export const chatSession = z.object({
  id: z.uuid(),
  title: z.string().min(1),
  model: z.string().min(1),
  message_count: z.number().int().min(0),
  created_at: z.iso.datetime(),
  last_message_at: z.iso.datetime().nullable(),
});

export const storedMessage = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string(),
  status: z.enum(['ok', 'refused', 'error']),
});

export const chatReply = z.object({
  reply: z.string().min(1),
  modelUsed: z.string().min(1),
});

export const contactAccepted = z.object({ message: z.string().min(1) });
