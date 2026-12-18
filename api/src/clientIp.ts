const firstHeaderValue = (value: string | undefined): string | undefined =>
  value
    ?.split(',')
    .map((part) => part.trim())
    .find(Boolean);

export const clientIp = (headers: Headers): string =>
  firstHeaderValue(headers.get('cf-connecting-ip') ?? undefined) ??
  firstHeaderValue(headers.get('x-forwarded-for') ?? undefined) ??
  'unknown';
