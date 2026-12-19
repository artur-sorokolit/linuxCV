export const locales = ["en", "uk", "ru"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export const offeredLocales: readonly Locale[] = ["en", "uk"];

export const isLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value);

export const isOfferedLocale = (value: string): value is Locale =>
  (offeredLocales as readonly string[]).includes(value);

export const localeTags: Record<Locale, string> = {
  en: "en-GB",
  uk: "uk-UA",
  ru: "ru-RU",
};
