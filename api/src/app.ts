import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import type { AppEnv } from './appEnv';
import { loadConfig } from './config';
import { httpError } from './httpError';
import { bodyLimit } from './middleware/bodyLimit';
import { errorResponse } from './middleware/errorResponse';
import { rateLimit } from './middleware/rateLimit';
import { contactRoutes } from './routes/contact';
import { healthRoutes } from './routes/health';
import { vitalsRoutes } from './routes/vitals';

const MAX_BODY_BYTES = 32 * 1024;
const VISITOR_HEADER = 'x-visitor-id';

export const createApp = () =>
  new Hono<AppEnv>()
    .use(secureHeaders())
    .use((c, next) =>
      cors({
        origin: loadConfig(c.env).corsOrigins,
        allowHeaders: ['Content-Type', VISITOR_HEADER],
      })(c, next)
    )
    .use(bodyLimit(MAX_BODY_BYTES))
    .route('/health', healthRoutes)
    .use('/api/*', rateLimit('API_LIMIT', 'Too many requests. Please slow down.'))
    .route('/api/contact', contactRoutes)
    .route('/api/vitals', vitalsRoutes)
    .notFound(() => {
      throw httpError(404, 'NOT_FOUND', 'Not Found');
    })
    .onError((error, c) => {
      const { status, body } = errorResponse(error);
      return c.json(body, status);
    });
