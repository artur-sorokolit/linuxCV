export type LogAttributes = Record<string, string | number | boolean | null>;

type Level = 'warn' | 'error';

export type LogSink = Record<Level, (body: string, attributes?: LogAttributes) => void>;

const MAX_EARLY_LOGS = 50;

export const createLogger = () => {
  let sink: LogSink | null = null;
  const earlyLogs: Array<[Level, string, LogAttributes | undefined]> = [];

  const write = (level: Level, body: string, attributes?: LogAttributes) => {
    if (sink) {
      sink[level](body, attributes);
    } else if (earlyLogs.length < MAX_EARLY_LOGS) {
      earlyLogs.push([level, body, attributes]);
    }
  };

  return {
    warn: (body: string, attributes?: LogAttributes) => write('warn', body, attributes),
    error: (body: string, attributes?: LogAttributes) => write('error', body, attributes),
    attach: (target: LogSink) => {
      sink = target;
      for (const [level, body, attributes] of earlyLogs.splice(0)) {
        target[level](body, attributes);
      }
    },
  };
};

export const logger = createLogger();
