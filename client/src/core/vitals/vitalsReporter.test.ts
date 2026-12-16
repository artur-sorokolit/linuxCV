import { describe, it, expect, vi } from 'vitest';
import type { Metric } from 'web-vitals';
import { createVitalsReporter } from './vitalsReporter';

const metric = (overrides: Partial<Metric>): Metric => ({
  name: 'LCP',
  value: 1834.567,
  rating: 'good',
  delta: 1834.567,
  id: 'v6-1-1',
  entries: [],
  navigationType: 'navigate',
  navigationId: 1,
  ...overrides,
});

const reporterWithSpy = () => {
  const send = vi.fn<(body: string) => void>();
  const reporter = createVitalsReporter({ path: '/projects', viewportWidth: 390, send });
  const sentBeacons = () => send.mock.calls.map(([body]) => JSON.parse(body) as unknown);
  return { reporter, send, sentBeacons };
};

describe('web vitals reporter', () => {
  it('sends the queued metrics with the landing page and screen width in one beacon', () => {
    const { reporter, sentBeacons } = reporterWithSpy();

    reporter.add(metric({}));
    reporter.add(metric({ id: 'v6-1-2', name: 'CLS', value: 0.0123456, delta: 0.0123456 }));
    reporter.flush();

    expect(sentBeacons()).toEqual([
      {
        path: '/projects',
        viewportWidth: 390,
        metrics: [
          { id: 'v6-1-1', name: 'LCP', value: 1835, rating: 'good', navigationType: 'navigate' },
          { id: 'v6-1-2', name: 'CLS', value: 0.0123, rating: 'good', navigationType: 'navigate' },
        ],
      },
    ]);
  });

  it('sends nothing when no metric is waiting', () => {
    const { reporter, send } = reporterWithSpy();

    reporter.flush();

    expect(send).not.toHaveBeenCalled();
  });

  it('does not resend metrics that already went out', () => {
    const { reporter, send } = reporterWithSpy();

    reporter.add(metric({}));
    reporter.flush();
    reporter.flush();

    expect(send).toHaveBeenCalledTimes(1);
  });

  it('sends only the newest value of a metric that grew before the flush', () => {
    const { reporter, sentBeacons } = reporterWithSpy();

    reporter.add(metric({ id: 'v6-1-3', name: 'INP', value: 120 }));
    reporter.add(metric({ id: 'v6-1-3', name: 'INP', value: 280, rating: 'needs-improvement' }));
    reporter.flush();

    expect(sentBeacons()).toEqual([
      expect.objectContaining({
        metrics: [expect.objectContaining({ value: 280, rating: 'needs-improvement' })],
      }),
    ]);
  });
});
