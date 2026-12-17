import type { Messages } from './en';

const itemWords: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: 'елемент',
  few: 'елементи',
  many: 'елементів',
};

const ukrainianPlurals = new Intl.PluralRules('uk-UA');

export const uk: Messages = {
  windowTitles: {
    chat: 'AI-асистент',
    about: 'Про мене',
    experience: 'Досвід',
    projects: 'Проєкти',
    education: 'Освіта',
    tech: 'Технології',
    contact: 'Контакти',
  },
  topBar: {
    activities: 'Діяльність',
  },
  language: {
    switcherLabel: 'Змінити мову',
  },
  desktop: {
    status: 'Відкритий до пропозицій',
    hint: 'Відкривайте папки, щоб дослідити мій робочий простір',
  },
  intro: {
    text: (bio, location) =>
      `${bio} Локація: ${location}. Відкрийте папку або запитайте AI-асистента про мою роботу.`,
    downloadCv: 'Завантажити CV (PDF, EN)',
  },
  banner: {
    title: 'Створімо щось',
    subtitle: 'класне разом',
    text: 'Маєте проєкт або хочете обговорити співпрацю?',
    button: 'Написати мені',
  },
  window: {
    minimize: 'Згорнути',
    maximize: 'Розгорнути',
    restore: 'Відновити',
    close: 'Закрити',
  },
  about: {
    greeting: 'Привіт, я Артур,',
  },
  experience: {
    title: 'Професійний',
    titleAccent: 'шлях',
  },
  projects: {
    root: 'root',
    folder: 'проєкти',
    itemCount: (count) => `${count} ${itemWords[ukrainianPlurals.select(count)] ?? 'елемента'}`,
    overview: 'Огляд',
    techStack: 'Технології',
    contributions: 'Внесок і архітектура',
    sourceCode: 'Вихідний код',
    open: 'Відкрити',
  },
  education: {
    title: 'Академічна',
    titleAccent: 'освіта',
    subtitle: 'Формальна освіта та професійне навчання',
    academicIcon: 'Освіта',
    coursesIcon: 'Сертифікати',
    graduated: (year) => `Випуск ${year}`,
    courses: 'Курси програмування',
    levels: {
      advanced: 'Просунутий',
      intermediate: 'Середній',
    },
  },
  tech: {
    title: 'Інструменти й',
    titleAccent: 'технології',
    subtitle: 'Технології, якими я втілюю ідеї в життя',
  },
  contact: {
    title: 'Хочете зв’язатися?',
    subtitle: 'Напишіть мені',
    name: 'Ім’я',
    namePlaceholder: 'Ваше ім’я',
    email: 'Email',
    emailPlaceholder: 'Ваш email',
    message: 'Повідомлення',
    messagePlaceholder: 'Ваше повідомлення',
    send: 'Надіслати',
    sending: 'Надсилаю...',
    success: 'Повідомлення надіслано!',
    error: 'Не вдалося надіслати. Спробуйте ще раз.',
  },
  notFound: {
    title: 'Сторінку не знайдено',
    back: 'Повернутися на робочий стіл',
  },
  chat: {
    title: 'AI-асистент',
    previousChats: 'Попередні чати',
    newChat: 'Новий чат',
    historyTitle: 'Попередні чати',
    noHistory: 'Попередніх чатів немає',
    placeholder: 'Запитайте що завгодно',
    stop: 'Зупинити генерацію',
    send: 'Надіслати повідомлення',
    emptyTitle: 'Запитайте мене про що завгодно',
    emptySubtitle: 'Я AI-асистент, навчений на портфоліо Артура',
    resize: 'Змінити ширину чату',
    resizeHint: 'Перетягніть, щоб змінити ширину, подвійний клік скидає її',
    noResponse: 'Немає відповіді',
    stopped: 'Генерацію зупинено.',
    connectionError: 'Не вдалося з’єднатися з AI.',
    suggestions: [
      'Який у тебе стек технологій?',
      'Розкажи про свій досвід',
      'Ти відкритий до пропозицій?',
      'Які проєкти ти створив?',
    ],
  },
};
