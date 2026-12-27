import { createMcpHandler } from '@modelcontextprotocol/server';
import { Hono } from 'hono';
import { log } from '../../log';
import type { AdminEnv } from '../adminEnv';
import { createTrackerMcpServer } from '../mcp/trackerMcpServer';
import { trackerContext } from '../trackerContext';

export const mcpRoutes = new Hono<AdminEnv>().all('/', (c) => {
  const handler = createMcpHandler(() => createTrackerMcpServer(trackerContext(c, 'claude')), {
    onerror: (error) => log.error('mcp.failed', error),
  });
  return handler.fetch(c.req.raw);
});
