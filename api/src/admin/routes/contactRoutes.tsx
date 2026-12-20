import { Hono } from 'hono';
import { httpError } from '../../httpError';
import { createDb } from '../../infrastructure/db/createDb';
import { D1ContactRepository } from '../../infrastructure/db/d1ContactRepository';
import { CloudflareMailer } from '../../infrastructure/mail/cloudflareMailer';
import { ContactService } from '../../services/contact.service';
import { loadAdminConfig } from '../adminConfig';
import { contactIdParam } from '../adminForms';
import type { AdminEnv } from '../adminEnv';
import { ContactsPage } from '../pages/ContactsPage';

const missingContact = () => httpError(404, 'NOT_FOUND', 'This message does not exist.');

export const contactRoutes = new Hono<AdminEnv>()
  .get('/', async (c) => {
    const contacts = await new D1ContactRepository(createDb(c.env)).list();
    return c.html(<ContactsPage contacts={contacts} />);
  })
  .post('/:id/resend', async (c) => {
    const id = contactIdParam.safeParse(c.req.param('id'));
    const repository = new D1ContactRepository(createDb(c.env));
    const stored = id.success ? await repository.find(id.data) : undefined;
    if (!stored) {
      throw missingContact();
    }
    const { contactFrom, contactTo } = loadAdminConfig(c.env);
    const mailer = new CloudflareMailer(c.env.EMAIL, { from: contactFrom, to: contactTo });
    await new ContactService(repository, mailer).notify(stored);
    return c.redirect('/contacts', 303);
  });
