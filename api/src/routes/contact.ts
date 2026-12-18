import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import type { AppEnv } from '../appEnv';
import { createDb } from '../infrastructure/db/createDb';
import { D1ContactRepository } from '../infrastructure/db/d1ContactRepository';
import { CloudflareMailer } from '../infrastructure/mail/cloudflareMailer';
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
    const { config, clientIpHash } = c.var;
    const form = c.req.valid('json');
    const service = new ContactService(
      new D1ContactRepository(createDb(c.env)),
      new CloudflareMailer(c.env.EMAIL, { from: config.contactFrom, to: config.contactTo })
    );

    await service.submit(form, clientIpHash);
    c.executionCtx.waitUntil(service.notify(form));

    return c.json({ message: 'Form submitted successfully' }, 201);
  }
);
