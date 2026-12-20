import { Hono } from 'hono';
import type { AppEnv } from '../appEnv';
import { createDb } from '../infrastructure/db/createDb';
import { D1ContactRepository } from '../infrastructure/db/d1ContactRepository';
import { CloudflareMailer } from '../infrastructure/mail/cloudflareMailer';
import { rateLimit } from '../middleware/rateLimit';
import { validate } from '../middleware/validate';
import { ContactService } from '../services/contact.service';
import { contactFormSchema } from '../validation/contact.schema';

const contactLimit = rateLimit({
  bucket: 'contact',
  limit: 3,
  windowSeconds: 60 * 60,
  message: 'Too many submissions. Please try again later.',
});

export const contactRoutes = new Hono<AppEnv>().post(
  '/',
  validate('json', contactFormSchema),
  contactLimit,
  async (c) => {
    const { config, clientIpHash } = c.var;
    const form = c.req.valid('json');
    const service = new ContactService(
      new D1ContactRepository(createDb(c.env)),
      new CloudflareMailer(c.env.EMAIL, { from: config.contactFrom, to: config.contactTo })
    );

    const id = await service.submit(form, clientIpHash);
    c.executionCtx.waitUntil(service.notify({ id, ...form }));

    return c.json({ message: 'Form submitted successfully' }, 201);
  }
);
