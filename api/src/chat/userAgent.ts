export interface UserAgentSummary {
  browser: string | null;
  os: string | null;
  isBot: boolean;
}

const BOT =
  /bot|crawler|spider|crawl|slurp|curl|wget|python-requests|headless|lighthouse|monitor|preview|facebookexternalhit|slackbot|discordbot|whatsapp|telegrambot/i;

const BROWSERS_MOST_SPECIFIC_FIRST: ReadonlyArray<readonly [RegExp, string]> = [
  [/Edg[A-Z]?\//, 'Edge'],
  [/(OPR|Opera)\//, 'Opera'],
  [/(Vivaldi)\//, 'Vivaldi'],
  [/Brave\//, 'Brave'],
  [/(SamsungBrowser)\//, 'Samsung Internet'],
  [/(Firefox|FxiOS)\//, 'Firefox'],
  [/(Chrome|CriOS)\//, 'Chrome'],
  [/Version\/[\d.]+.*Safari\//, 'Safari'],
];

const SYSTEMS_MOST_SPECIFIC_FIRST: ReadonlyArray<readonly [RegExp, string]> = [
  [/Windows NT/, 'Windows'],
  [/Android/, 'Android'],
  [/(iPhone|iPad|iPod)/, 'iOS'],
  [/(Mac OS X|Macintosh)/, 'macOS'],
  [/CrOS/, 'ChromeOS'],
  [/Linux/, 'Linux'],
];

const firstMatch = (patterns: ReadonlyArray<readonly [RegExp, string]>, raw: string) =>
  patterns.find(([pattern]) => pattern.test(raw))?.[1] ?? null;

export const summarizeUserAgent = (raw: string | undefined): UserAgentSummary => {
  if (!raw) {
    return { browser: null, os: null, isBot: false };
  }
  if (BOT.test(raw)) {
    return { browser: null, os: null, isBot: true };
  }
  return {
    browser: firstMatch(BROWSERS_MOST_SPECIFIC_FIRST, raw),
    os: firstMatch(SYSTEMS_MOST_SPECIFIC_FIRST, raw),
    isBot: false,
  };
};
