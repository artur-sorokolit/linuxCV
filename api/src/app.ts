import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import type { AppEnv } from './appEnv';
import { VISITOR_HEADER } from './chat/visitor';
import type { AppDependencies } from './composition/dependencies';
import { httpError } from './httpError';
import { bodyLimit } from './middleware/bodyLimit';
import { errorResponse } from './middleware/errorResponse';
import { requestContext } from './middleware/requestContext';
import { chatRoutes } from './routes/chat';
import { contactRoutes } from './routes/contact';
import { healthRoutes } from './routes/health';
import { vitalsRoutes } from './routes/vitals';

const MAX_BODY_BYTES = 32 * 1024;
const PREFLIGHT_CACHE_SECONDS = 2 * 60 * 60;

export const createApp = ({ llm, settings }: AppDependencies) =>
  new Hono<AppEnv>()
    .use(
      secureHeaders({
        contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
      })
    )
    .use(requestContext)
    .use((c, next) =>
      cors({
        origin: c.var.config.corsOrigins,
        allowHeaders: ['Content-Type', VISITOR_HEADER],
        maxAge: PREFLIGHT_CACHE_SECONDS,
      })(c, next)
    )
    .use(bodyLimit(MAX_BODY_BYTES))
    .route('/health', healthRoutes)
    .route('/api/chat', chatRoutes(llm, settings))
    .route('/api/contact', contactRoutes)
    .route('/api/vitals', vitalsRoutes)
    .notFound(() => {
      throw httpError(404, 'NOT_FOUND', 'Not Found');
    })
    .onError((error, c) => {
      const { status, body } = errorResponse(error);
      return c.json(body, status);
    });
