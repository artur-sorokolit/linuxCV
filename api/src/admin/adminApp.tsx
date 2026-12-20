import { Hono } from 'hono';
import { csrf } from 'hono/csrf';
import { secureHeaders } from 'hono/secure-headers';
import { httpError } from '../httpError';
import { errorResponse } from '../middleware/errorResponse';
import { accessGuard } from './access/accessGuard';
import type { AccessKeys } from './access/accessKeys';
import type { AdminEnv } from './adminEnv';
import { ADMIN_STYLES } from './pages/adminStyles';
import { ErrorPage } from './pages/ErrorPage';
import { contactRoutes } from './routes/contactRoutes';
import { sessionRoutes } from './routes/sessionRoutes';
import { settingsRoutes } from './routes/settingsRoutes';

export interface AdminDependencies {
  accessKeys: AccessKeys;
}

export const createAdminApp = ({ accessKeys }: AdminDependencies) =>
  new Hono<AdminEnv>()
    .use(
      secureHeaders({
        contentSecurityPolicy: {
          defaultSrc: ["'none'"],
          styleSrc: ["'self'"],
          formAction: ["'self'"],
          baseUri: ["'none'"],
          frameAncestors: ["'none'"],
        },
        referrerPolicy: 'no-referrer',
      })
    )
    .use(async (c, next) => {
      await next();
      c.header('X-Robots-Tag', 'noindex, nofollow');
      c.header('Cache-Control', 'no-store');
    })
    .use(accessGuard(accessKeys))
    .use(csrf())
    .get('/admin.css', (c) =>
      c.body(ADMIN_STYLES, 200, { 'Content-Type': 'text/css; charset=utf-8' })
    )
    .get('/', (c) => c.redirect('/sessions'))
    .route('/sessions', sessionRoutes)
    .route('/contacts', contactRoutes)
    .route('/settings', settingsRoutes)
    .notFound(() => {
      throw httpError(404, 'NOT_FOUND', 'Nothing here.');
    })
    .onError((error, c) => {
      const { status, body } = errorResponse(error);
      return c.html(<ErrorPage status={status} message={body.error.message} />, status);
    });
