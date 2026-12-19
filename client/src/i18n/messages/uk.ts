import { chatSuggestions } from '../../../../shared/data/chatSuggestions';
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
    title: 'Робочий стіл',
    status: 'Відкритий до пропозицій',
    hint: 'Відкривайте папки, щоб дослідити мій робочий простір',
    backToLanding: '← лендинг',
  },
  landing: {
    nav: {
      label: 'Головна навігація',
      experience: 'Досвід',
      skills: 'Навички',
      contact: 'Контакти',
      languages: 'Мова',
      openDesktop: 'Відкрити мій робочий стіл',
    },
    hero: {
      headline: 'Артур, full-stack інженер. Будую вебпродукти від початку до кінця.',
      intro: (location) =>
        `Здебільшого TypeScript, React, Node.js і Python (Django, FastAPI) на PostgreSQL. Локація: ${location}.`,
      emailMe: 'Написати мені',
      downloadCv: 'Завантажити CV · PDF',
      photoAlt: 'Артур Сороколіт біля моря',
      photoCaption: 'РИС. 1 — cool_developer.jpg',
    },
    experience: {
      pickCompany: 'обери компанію ↑',
      education: 'освіта',
      basedIn: 'живу в',
      workRights: 'повне право на роботу у Великій Британії',
    },
    skills: {
      summaries: {
        frontend: 'Екрани, які люди бачать і читають: швидкі, доступні, на будь-якому пристрої.',
        backend: 'Сервіси й API за екранами: надійні, протестовані, легкі в розвитку.',
        databases: 'Де живуть дані: продумана структура і швидкі запити.',
        devops: 'Як усе доїжджає до людей і не падає: контейнери, пайплайни, моніторинг.',
        testing: 'Як я знаю, що воно працює і безпечне: тести, рев’ю, безпечні налаштування.',
        ai: 'Робота з LLM і чесна оцінка того, як насправді працюють кодові агенти.',
      },
    },
    contact: {
      heading: 'Маєте продукт на думці?',
      accent: 'Поговорімо.',
      copy: 'Копіювати',
      copied: 'Скопійовано',
      reply: '← відповідаю протягом дня',
    },
    startx: {
      command: '~/artur-sorokolit.uk $ startx',
      text: 'Відкрийте темну Linux-версію сайту з AI-агентом.',
      press: 'Натисніть D →',
    },
    footer: {
      online: 'онлайн',
      rights: '© 2026 Артур Сороколіт',
      desktopShortcut: 'D робочий стіл',
      top: '↑ вгору',
    },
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
    errors: {
      network:
        'Не вдалося з’єднатися із сервером. Зазвичай це означає забагато запитів за кілька секунд або обрив з’єднання. Зачекайте близько 10 секунд і спробуйте ще раз.',
      rateLimited: 'Забагато повідомлень за короткий час. Зачекайте хвилину і спробуйте ще раз.',
      dailyLimit: 'Ви вичерпали денний ліміт у 100 повідомлень. Поверніться завтра.',
      modelsBusy: 'Усі безкоштовні AI-моделі зараз зайняті. Спробуйте за хвилину.',
      modelTimeout: 'Модель відповідала занадто довго. Спробуйте ще раз або виберіть іншу модель.',
      modelError: 'AI-модель не змогла відповісти. Спробуйте ще раз або виберіть іншу модель.',
      chatUnavailable: 'Чат зараз недоступний. Ви можете написати Артуру на пошту.',
      streamCut: 'Відповідь обірвалася, бо зникло з’єднання. Надішліть повідомлення ще раз.',
      sessionNotFound: 'Цієї розмови більше немає. Почніть новий чат.',
      invalidMessage: 'Повідомлення не надіслано: воно порожнє або задовге.',
      serverUnavailable: (status) =>
        `Сервер зараз недоступний (HTTP ${status}). Спробуйте за хвилину.`,
      unknown: (code) => `Щось пішло не так на сервері (${code}). Спробуйте ще раз.`,
    },
    suggestions: chatSuggestions.uk,
  },
};
