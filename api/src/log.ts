type LogFields = Record<string, string | number | boolean | null | undefined>;

export const describeFailure = (error: unknown): LogFields =>
  error instanceof Error
    ? { errorName: error.name, errorMessage: error.message, errorStack: error.stack }
    : { errorMessage: String(error) };

export const log = {
  info: (event: string, fields: LogFields = {}): void => console.log({ event, ...fields }),
  warn: (event: string, fields: LogFields = {}): void => console.warn({ event, ...fields }),
  error: (event: string, error: unknown, fields: LogFields = {}): void =>
    console.error({ event, ...fields, ...describeFailure(error) }),
};
