import type { Locale } from "./locales";

export const chatSuggestions: Record<Locale, readonly string[]> = {
  en: [
    "What's your tech stack?",
    "Tell me about your experience",
    "Are you open to work?",
    "What projects have you built?",
  ],
  uk: [
    "Який у тебе стек технологій?",
    "Розкажи про свій досвід",
    "Ти відкритий до пропозицій?",
    "Які проєкти ти створив?",
  ],
  ru: [
    "Какой у тебя стек технологий?",
    "Расскажи о своём опыте",
    "Ты открыт к предложениям?",
    "Какие проекты ты создал?",
  ],
};

export const allChatSuggestions: readonly string[] =
  Object.values(chatSuggestions).flat();
