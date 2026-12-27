import { env } from 'cloudflare:workers';
import {
  applicationDraftSchema,
  type Application,
  type ApplicationFields,
} from '../../src/applications/application';
import { ApplicationTracker } from '../../src/applications/applicationTracker';
import { createDb } from '../../src/infrastructure/db/createDb';
import { D1ApplicationRepository } from '../../src/infrastructure/db/d1ApplicationRepository';
import { OWNER_EMAIL } from './adminRequest';

export const tracker = () =>
  new ApplicationTracker(new D1ApplicationRepository(createDb(env)), {
    email: OWNER_EMAIL,
    channel: 'web',
  });

export const seedApplication = async (
  fields: Partial<ApplicationFields> = {}
): Promise<Application> => {
  const draft = applicationDraftSchema.parse({ company: 'Acme', role: 'Engineer', ...fields });
  const [{ application }] = await tracker().add([{ draft, allowDuplicate: true }]);
  return application;
};
