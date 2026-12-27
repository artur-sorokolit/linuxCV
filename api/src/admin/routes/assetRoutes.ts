import { Hono } from 'hono';
import { ADMIN_ASSETS } from '../../generated/adminAssets';
import { httpError } from '../../httpError';
import type { AdminEnv } from '../adminEnv';

const CONTENT_TYPES = {
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
} as const;

export const assetRoutes = new Hono<AdminEnv>().get('/:name', (c) => {
  const asset = ADMIN_ASSETS.find(({ name }) => name === c.req.param('name'));
  if (!asset) {
    throw httpError(404, 'NOT_FOUND', 'Nothing here.');
  }
  return c.body(asset.content, 200, { 'Content-Type': CONTENT_TYPES[asset.kind] });
});
