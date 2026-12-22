import { chatSuggestions } from '../../../../shared/data/chatSuggestions';
import type { Messages } from './en';

const itemWords: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: 'елемент',
  few: 'елементи',
  many: 'елементів',
};

const toolWords: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: 'інструмент',
  few: 'інструменти',
  many: 'інструментів',
};

const ukrainianPlurals = new Intl.PluralRules('uk-UA');

export const uk: Messages = {
  windowTitles: {
    chat: 'AI-термінал',
    about: 'Про мене',
    experience: 'Досвід',
    projects: 'Проєкти',
    education: 'Освіта',
    tech: 'Технології',
    contact: 'Контакти',
  },
  topBar: {
    activities: 'Діяльність',
    pitch: 'Створімо щось разом',
    sendMessage: 'написати',
    logOut: 'Вийти',
    openMenu: 'Відкрити меню сеансу',
    mute: 'Вимкнути звуки',
    unmute: 'Увімкнути звуки',
  },
  systemMenu: {
    session: (location) => `сеанс · ${location}`,
    downloadCv: 'Завантажити CV',
    copyEmail: 'Скопіювати пошту',
    copied: 'Скопійовано',
    logOut: 'Вийти',
    logOutHint: 'Назад до світлої сторінки',
  },
  language: {
    switcherLabel: 'Змінити мову',
  },
  desktop: {
    status: 'Відкритий до пропозицій',
    hint: 'Відкривайте папки, щоб дослідити мій робочий простір',
    dock: 'Панель застосунків',
  },
  intro: {
    text: (bio, location) =>
      `${bio} Локація: ${location}. Відкрийте папку або запитайте AI-асистента про мою роботу.`,
    downloadCv: 'Завантажити CV (PDF, EN)',
  },
  prompt: {
    sender: 'artur@dev · щойно',
    title: 'Створімо щось разом',
    text: 'Маєте проєкт або хочете обговорити співпрацю?',
    send: 'Написати мені',
    later: 'Пізніше',
    close: 'Закрити повідомлення',
  },
  window: {
    minimize: 'Згорнути',
    maximize: 'Розгорнути',
    restore: 'Відновити',
    close: 'Закрити',
    resize: 'Змінити ширину термінала',
    resizeHint: 'Перетягніть, щоб змінити ширину, подвійний клік скидає її',
    playVoice: 'Увімкнути голосове',
    pauseVoice: 'Поставити голосове на паузу',
    voice: 'голос',
  },
  experience: {
    builtHere: 'створив тут:',
  },
  projects: {
    all: 'Усі',
    work: 'Робочі',
    personal: 'Власні',
    filter: 'Фільтр проєктів',
    root: 'root',
    folder: 'проєкти',
    itemCount: (count) => `${count} ${itemWords[ukrainianPlurals.select(count)] ?? 'елемента'}`,
    openSite: 'відкрити сайт',
    sourceCode: 'вихідний код',
    role: 'роль',
    when: 'коли',
    where: 'де',
    personalProject: 'власний проєкт',
    seeExperience: 'досвід',
    built: 'що я зробив',
    stack: 'стек',
  },
  education: {
    degree: 'Ступінь',
    school: 'Заклад',
    country: 'Країна',
    usedIn: 'Застосовую',
  },
  tech: {
    categories: 'Розділи стеку',
    toolCount: (count) => `${count} ${toolWords[ukrainianPlurals.select(count)] ?? 'інструмента'}`,
  },
  contact: {
    title: 'Нове повідомлення',
    to: 'Кому',
    name: 'Ім’я',
    namePlaceholder: 'Ваше ім’я',
    from: 'Від',
    fromPlaceholder: 'your@email.com',
    subject: 'Тема',
    subjectPlaceholder: 'Попрацюймо разом',
    message: 'Повідомлення',
    messagePlaceholder: 'Привіт, Артуре, …',
    send: 'Надіслати',
    sending: 'Надсилаю…',
    success: 'Повідомлення надіслано. Відповім на вашу пошту.',
    error: 'Не вдалося надіслати. Спробуйте ще раз.',
  },
  notFound: {
    title: 'Сторінку не знайдено',
    back: 'Повернутися на робочий стіл',
  },
  chat: {
    previousChats: 'Попередні чати',
    history: 'історія',
    newChat: 'Новий чат',
    newChatShort: 'новий',
    model: 'AI-модель',
    historyTitle: 'Попередні чати',
    noHistory: 'Попередніх чатів немає',
    note: 'цей термінал - AI. запитайте його про що завгодно',
    enter: 'Enter',
    stop: 'Зупинити генерацію',
    stopShort: 'Стоп',
    noResponse: 'Немає відповіді',
    stopped: 'Генерацію зупинено.',
    openWindow: 'відкрити',
    try: 'спробуйте:',
    shortcuts: [
      { label: 'стек', question: chatSuggestions.uk[0] },
      { label: 'досвід', question: chatSuggestions.uk[1] },
      { label: 'пропозиції', question: chatSuggestions.uk[2] },
      { label: 'контакти', question: 'Як з тобою зв’язатися?' },
    ],
    questions: [
      'Що він будував в UITOP?',
      'Як він скоротив час запитів на 35%?',
      'Чи відкритий він до пропозицій?',
      'У чому він найсильніший?',
    ],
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
