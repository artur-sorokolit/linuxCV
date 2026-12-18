import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import type { AppEnv } from '../appEnv';
import { clientIp } from '../clientIp';
import { loadConfig } from '../config';
import { createDb } from '../infrastructure/db/createDb';
import { D1ContactRepository } from '../infrastructure/db/d1ContactRepository';
import { CloudflareMailer } from '../infrastructure/mail/cloudflareMailer';
import { hashIp } from '../ipHash';
import { validationError } from '../middleware/parseInput';
import { ContactService } from '../services/contact.service';
import { contactFormSchema } from '../validation/contact.schema';

export const contactRoutes = new Hono<AppEnv>().post(
  '/',
  zValidator('json', contactFormSchema, (result) => {
    if (!result.success) {
      throw validationError(result.error.issues);
    }
  }),
  async (c) => {
    const config = loadConfig(c.env);
    const form = c.req.valid('json');
    const service = new ContactService(
      new D1ContactRepository(createDb(c.env)),
      new CloudflareMailer(c.env.EMAIL, { from: config.contactFrom, to: config.contactTo })
    );

    await service.submit(form, await hashIp(config.ipHashSalt, clientIp(c.req.raw.headers)));
    c.executionCtx.waitUntil(service.notify(form));

    return c.json({ message: 'Form submitted successfully' }, 201);
  }
);
