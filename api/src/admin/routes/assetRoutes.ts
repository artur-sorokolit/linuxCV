import { Hono } from 'hono';
import { decodeBase64 } from 'hono/utils/encode';
import { ADMIN_ASSETS } from '../../generated/adminAssets';
import { httpError } from '../../httpError';
import type { AdminEnv } from '../adminEnv';

const CONTENT_TYPES = {
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  woff2: 'font/woff2',
} as const;

export const assetRoutes = new Hono<AdminEnv>().get('/:name', (c) => {
  const asset = ADMIN_ASSETS.find(({ name }) => name === c.req.param('name'));
  if (!asset) {
    throw httpError(404, 'NOT_FOUND', 'Nothing here.');
  }
  return c.body(decodeBase64(asset.base64), 200, {
    'Content-Type': CONTENT_TYPES[asset.kind],
    'Cache-Control': 'private, max-age=31536000, immutable',
  });
});
