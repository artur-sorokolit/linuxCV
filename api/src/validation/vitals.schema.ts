import { z } from 'zod';

const MAX_PATH_LENGTH = 200;
const MAX_METRICS_PER_BEACON = 10;
const MAX_METRIC_VALUE = 600_000;
const MAX_VIEWPORT_WIDTH = 10_000;
const PRINTABLE_ASCII = /^[\x20-\x7E]*$/;

const printable = () => z.string().regex(PRINTABLE_ASCII);

const metricSchema = z.object({
  id: printable().min(1).max(64),
  name: z.enum(['LCP', 'INP', 'CLS', 'FCP', 'TTFB']),
  value: z.number().min(0).max(MAX_METRIC_VALUE),
  rating: z.enum(['good', 'needs-improvement', 'poor']),
  navigationType: printable().max(32),
});

const beaconSchema = z.object({
  path: printable().startsWith('/').max(MAX_PATH_LENGTH),
  viewportWidth: z.number().int().min(0).max(MAX_VIEWPORT_WIDTH),
  metrics: z.array(metricSchema).min(1).max(MAX_METRICS_PER_BEACON),
});

const jsonText = z.string().transform((body, ctx): unknown => {
  try {
    return JSON.parse(body);
  } catch {
    ctx.addIssue({ code: 'custom', message: 'Body is not valid JSON' });
    return z.NEVER;
  }
});
export const vitalsBeaconSchema = jsonText.pipe(beaconSchema);

export type VitalsBeacon = z.infer<typeof beaconSchema>;
