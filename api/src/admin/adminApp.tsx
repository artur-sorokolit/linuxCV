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
import { applicationRoutes } from './routes/applicationRoutes';
import { assetRoutes } from './routes/assetRoutes';
import { claudeRoutes } from './routes/claudeRoutes';
import { contactRoutes } from './routes/contactRoutes';
import { mcpRoutes } from './routes/mcpRoutes';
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
          scriptSrc: ["'self'"],
          connectSrc: ["'self'"],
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
    .route('/mcp', mcpRoutes)
    .use(csrf())
    .get('/admin.css', (c) =>
      c.body(ADMIN_STYLES, 200, { 'Content-Type': 'text/css; charset=utf-8' })
    )
    .route('/assets', assetRoutes)
    .get('/', (c) => c.redirect('/applications'))
    .route('/applications', applicationRoutes)
    .route('/claude', claudeRoutes)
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
