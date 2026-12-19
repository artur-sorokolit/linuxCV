import { chatSuggestions } from '../../../../shared/data/chatSuggestions';
import type { Messages } from './en';

const itemWords: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: 'элемент',
  few: 'элемента',
  many: 'элементов',
};

const russianPlurals = new Intl.PluralRules('ru-RU');

export const ru: Messages = {
  windowTitles: {
    chat: 'AI-ассистент',
    about: 'Обо мне',
    experience: 'Опыт',
    projects: 'Проекты',
    education: 'Образование',
    tech: 'Технологии',
    contact: 'Контакты',
  },
  topBar: {
    activities: 'Обзор',
  },
  language: {
    switcherLabel: 'Сменить язык',
  },
  desktop: {
    title: 'Рабочий стол',
    status: 'Открыт к предложениям',
    hint: 'Открывайте папки, чтобы изучить моё рабочее пространство',
    backToLanding: '← лендинг',
  },
  landing: {
    nav: {
      label: 'Главная навигация',
      experience: 'Опыт',
      skills: 'Навыки',
      contact: 'Контакты',
      languages: 'Язык',
      openDesktop: 'Открыть мой рабочий стол',
    },
    hero: {
      headline: 'Артур, full-stack инженер. Строю веб-продукты от начала до конца.',
      intro: (location) =>
        `В основном TypeScript, React, Node.js и Python (Django, FastAPI) на PostgreSQL. Локация: ${location}.`,
      emailMe: 'Написать мне',
      downloadCv: 'Скачать CV · PDF',
      photoAlt: 'Артур Сороколит у моря',
      photoCaption: 'РИС. 1 — cool_developer.jpg',
    },
    experience: {
      pickCompany: 'выбери компанию ↑',
      education: 'образование',
      basedIn: 'живу в',
      workRights: 'полное право на работу в Великобритании',
    },
    skills: {
      summaries: {
        frontend: 'Экраны, которые люди видят и читают: быстрые, доступные, на любом устройстве.',
        backend: 'Сервисы и API за экранами: надёжные, протестированные, легко развиваемые.',
        databases: 'Где живут данные: продуманная структура и быстрые запросы.',
        devops: 'Как всё доезжает до людей и не падает: контейнеры, пайплайны, мониторинг.',
        testing: 'Как я знаю, что это работает и безопасно: тесты, ревью, безопасные настройки.',
        ai: 'Работа с LLM и честная оценка того, как на самом деле работают кодовые агенты.',
      },
    },
    contact: {
      heading: 'Есть продукт на уме?',
      accent: 'Давайте поговорим.',
      copy: 'Копировать',
      copied: 'Скопировано',
      reply: '← отвечаю в течение дня',
    },
    startx: {
      command: '~/artur-sorokolit.uk $ startx',
      text: 'Откройте тёмную Linux-версию сайта с AI-агентом.',
      press: 'Нажмите D →',
    },
    footer: {
      online: 'онлайн',
      rights: '© 2026 Артур Сороколит',
      desktopShortcut: 'D рабочий стол',
      top: '↑ вверх',
    },
  },
  intro: {
    text: (bio, location) =>
      `${bio} Локация: ${location}. Откройте папку или спросите AI-ассистента о моей работе.`,
    downloadCv: 'Скачать CV (PDF, EN)',
  },
  banner: {
    title: 'Давайте создадим',
    subtitle: 'что-то классное',
    text: 'Есть проект или хотите обсудить сотрудничество?',
    button: 'Написать мне',
  },
  window: {
    minimize: 'Свернуть',
    maximize: 'Развернуть',
    restore: 'Восстановить',
    close: 'Закрыть',
  },
  about: {
    greeting: 'Привет, я Артур,',
  },
  experience: {
    title: 'Профессиональный',
    titleAccent: 'путь',
  },
  projects: {
    root: 'root',
    folder: 'проекты',
    itemCount: (count) => `${count} ${itemWords[russianPlurals.select(count)] ?? 'элемента'}`,
    overview: 'Обзор',
    techStack: 'Технологии',
    contributions: 'Вклад и архитектура',
    sourceCode: 'Исходный код',
    open: 'Открыть',
  },
  education: {
    title: 'Академическое',
    titleAccent: 'образование',
    subtitle: 'Высшее образование и профессиональное обучение',
    academicIcon: 'Образование',
    coursesIcon: 'Сертификаты',
    graduated: (year) => `Выпуск ${year}`,
    courses: 'Курсы программирования',
    levels: {
      advanced: 'Продвинутый',
      intermediate: 'Средний',
    },
  },
  tech: {
    title: 'Инструменты и',
    titleAccent: 'технологии',
    subtitle: 'Технологии, с помощью которых я воплощаю идеи в жизнь',
  },
  contact: {
    title: 'Хотите связаться?',
    subtitle: 'Напишите мне',
    name: 'Имя',
    namePlaceholder: 'Ваше имя',
    email: 'Email',
    emailPlaceholder: 'Ваш email',
    message: 'Сообщение',
    messagePlaceholder: 'Ваше сообщение',
    send: 'Отправить',
    sending: 'Отправляю...',
    success: 'Сообщение отправлено!',
    error: 'Не удалось отправить. Попробуйте ещё раз.',
  },
  notFound: {
    title: 'Страница не найдена',
    back: 'Вернуться на рабочий стол',
  },
  chat: {
    title: 'AI-ассистент',
    previousChats: 'Предыдущие чаты',
    newChat: 'Новый чат',
    historyTitle: 'Предыдущие чаты',
    noHistory: 'Предыдущих чатов нет',
    placeholder: 'Спросите что угодно',
    stop: 'Остановить генерацию',
    send: 'Отправить сообщение',
    emptyTitle: 'Спросите меня о чём угодно',
    emptySubtitle: 'Я AI-ассистент, обученный на портфолио Артура',
    resize: 'Изменить ширину чата',
    resizeHint: 'Перетащите, чтобы изменить ширину, двойной клик сбрасывает её',
    noResponse: 'Нет ответа',
    stopped: 'Генерация остановлена.',
    errors: {
      network:
        'Не удалось связаться с сервером. Обычно это значит слишком много запросов за несколько секунд или обрыв соединения. Подождите около 10 секунд и попробуйте снова.',
      rateLimited:
        'Слишком много сообщений за короткое время. Подождите минуту и попробуйте снова.',
      dailyLimit: 'Вы исчерпали дневной лимит в 100 сообщений. Возвращайтесь завтра.',
      modelsBusy: 'Все бесплатные AI-модели сейчас заняты. Попробуйте через минуту.',
      modelTimeout: 'Модель отвечала слишком долго. Попробуйте снова или выберите другую модель.',
      modelError: 'AI-модель не смогла ответить. Попробуйте снова или выберите другую модель.',
      chatUnavailable: 'Чат сейчас недоступен. Вы можете написать Артуру на почту.',
      streamCut: 'Ответ оборвался, потому что пропало соединение. Отправьте сообщение ещё раз.',
      sessionNotFound: 'Этого разговора больше нет. Начните новый чат.',
      invalidMessage: 'Сообщение не отправлено: оно пустое или слишком длинное.',
      serverUnavailable: (status) =>
        `Сервер сейчас недоступен (HTTP ${status}). Попробуйте через минуту.`,
      unknown: (code) => `Что-то пошло не так на сервере (${code}). Попробуйте снова.`,
    },
    suggestions: chatSuggestions.ru,
  },
};
