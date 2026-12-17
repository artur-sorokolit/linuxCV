import { describe, it, expect, vi } from 'vitest';
import { createAnalytics, type AnalyticsSink } from './analytics';

const CHAT_MESSAGE = {
  model_id: 'free',
  message_length: 24,
  is_new_session: true,
  suggested: true,
};

const sinkSpy = () => {
  const capture = vi.fn<AnalyticsSink['capture']>();
  return { sink: { capture }, capture };
};

describe('analytics', () => {
  it('sends an event straight away once the analytics tool is ready', () => {
    const analytics = createAnalytics();
    const { sink, capture } = sinkSpy();
    analytics.attach(sink);

    analytics.track({
      name: 'window_opened',
      properties: { window_id: 'projects', window_title: 'Projects' },
    });

    expect(capture).toHaveBeenCalledWith('window_opened', {
      window_id: 'projects',
      window_title: 'Projects',
    });
  });

  it('keeps events that happen before the tool has loaded and sends them in order', () => {
    const analytics = createAnalytics();
    const { sink, capture } = sinkSpy();

    analytics.track({
      name: 'window_opened',
      properties: { window_id: 'about', window_title: 'About Me' },
    });
    analytics.track({ name: 'chat_message_sent', properties: CHAT_MESSAGE });
    analytics.attach(sink);

    expect(capture.mock.calls).toEqual([
      ['window_opened', { window_id: 'about', window_title: 'About Me' }],
      ['chat_message_sent', CHAT_MESSAGE],
    ]);
  });

  it('does not send an early event twice', () => {
    const analytics = createAnalytics();
    const { sink, capture } = sinkSpy();

    analytics.track({ name: 'contact_form_submitted' });
    analytics.attach(sink);
    analytics.attach(sink);

    expect(capture).toHaveBeenCalledTimes(1);
  });

  it('stops holding events when the tool never loads', () => {
    const analytics = createAnalytics();
    const { sink, capture } = sinkSpy();

    for (let i = 0; i < 200; i += 1) {
      analytics.track({
        name: 'window_opened',
        properties: { window_id: 'about', window_title: 'About Me' },
      });
    }
    analytics.attach(sink);

    expect(capture.mock.calls.length).toBeLessThan(200);
  });
});
