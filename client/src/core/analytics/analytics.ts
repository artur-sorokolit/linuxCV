export type AnalyticsEvent =
  | { name: 'window_opened'; properties: { window_id: string; window_title: string } }
  | {
      name: 'chat_message_sent';
      properties: {
        model_id: string;
        message_length: number;
        is_new_session: boolean;
        suggested: boolean;
      };
    }
  | { name: 'chat_response_received'; properties: { model_id: string; reply_length: number } }
  | { name: 'chat_generation_stopped'; properties?: undefined }
  | { name: 'chat_session_loaded'; properties: { message_count: number } }
  | { name: 'project_opened'; properties: { project_id: string | number; project_title: string } }
  | {
      name: 'project_link_clicked';
      properties: { project_id: string | number; link_type: 'source_code' | 'demo' };
    }
  | { name: 'contact_link_clicked'; properties: { link_type: 'email' | 'github' | 'linkedin' } }
  | { name: 'contact_form_submitted'; properties?: undefined }
  | { name: 'contact_form_failed'; properties: { status_code: number | null } }
  | { name: 'language_switched'; properties: { from: string; to: string } };

export type AnalyticsSink = {
  capture: (name: AnalyticsEvent['name'], properties?: AnalyticsEvent['properties']) => void;
};

const MAX_EARLY_EVENTS = 50;

export const createAnalytics = () => {
  let sink: AnalyticsSink | null = null;
  const earlyEvents: AnalyticsEvent[] = [];

  const send = (target: AnalyticsSink, event: AnalyticsEvent) =>
    target.capture(event.name, event.properties);

  return {
    track: (event: AnalyticsEvent) => {
      if (sink) {
        send(sink, event);
      } else if (earlyEvents.length < MAX_EARLY_EVENTS) {
        earlyEvents.push(event);
      }
    },
    attach: (target: AnalyticsSink) => {
      sink = target;
      for (const event of earlyEvents.splice(0)) {
        send(target, event);
      }
    },
  };
};

export const analytics = createAnalytics();

export const track = analytics.track;
