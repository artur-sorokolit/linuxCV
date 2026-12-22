import { chatSuggestions } from '../../../../shared/data/chatSuggestions';
import type { Messages } from './en';

const itemWords: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: 'элемент',
  few: 'элемента',
  many: 'элементов',
};

const toolWords: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: 'инструмент',
  few: 'инструмента',
  many: 'инструментов',
};

const russianPlurals = new Intl.PluralRules('ru-RU');

export const ru: Messages = {
  windowTitles: {
    chat: 'AI-терминал',
    about: 'Обо мне',
    experience: 'Опыт',
    projects: 'Проекты',
    education: 'Образование',
    tech: 'Технологии',
    contact: 'Контакты',
  },
  topBar: {
    activities: 'Обзор',
    pitch: 'Давайте создадим что-то вместе',
    sendMessage: 'написать',
    logOut: 'Выйти',
    openMenu: 'Открыть меню сеанса',
    mute: 'Выключить звуки',
    unmute: 'Включить звуки',
  },
  systemMenu: {
    session: (location) => `сеанс · ${location}`,
    downloadCv: 'Скачать CV',
    copyEmail: 'Скопировать почту',
    copied: 'Скопировано',
    logOut: 'Выйти',
    logOutHint: 'Назад к светлой странице',
  },
  language: {
    switcherLabel: 'Сменить язык',
  },
  desktop: {
    status: 'Открыт к предложениям',
    hint: 'Открывайте папки, чтобы изучить моё рабочее пространство',
    dock: 'Панель приложений',
  },
  intro: {
    text: (bio, location) =>
      `${bio} Локация: ${location}. Откройте папку или спросите AI-ассистента о моей работе.`,
    downloadCv: 'Скачать CV (PDF, EN)',
  },
  prompt: {
    sender: 'artur@dev · только что',
    title: 'Давайте создадим что-то вместе',
    text: 'Есть проект или хотите обсудить сотрудничество?',
    send: 'Написать мне',
    later: 'Позже',
    close: 'Закрыть сообщение',
  },
  window: {
    minimize: 'Свернуть',
    maximize: 'Развернуть',
    restore: 'Восстановить',
    close: 'Закрыть',
    resize: 'Изменить ширину терминала',
    resizeHint: 'Перетащите, чтобы изменить ширину, двойной клик сбрасывает её',
    playVoice: 'Включить голосовое',
    pauseVoice: 'Поставить голосовое на паузу',
    voice: 'голос',
  },
  experience: {
    builtHere: 'создал здесь:',
  },
  projects: {
    all: 'Все',
    work: 'Рабочие',
    personal: 'Личные',
    filter: 'Фильтр проектов',
    root: 'root',
    folder: 'проекты',
    itemCount: (count) => `${count} ${itemWords[russianPlurals.select(count)] ?? 'элемента'}`,
    openSite: 'открыть сайт',
    sourceCode: 'исходный код',
    role: 'роль',
    when: 'когда',
    where: 'где',
    personalProject: 'личный проект',
    seeExperience: 'опыт',
    built: 'что я сделал',
    stack: 'стек',
  },
  education: {
    degree: 'Степень',
    school: 'Вуз',
    country: 'Страна',
    usedIn: 'Применяю',
  },
  tech: {
    categories: 'Разделы стека',
    toolCount: (count) => `${count} ${toolWords[russianPlurals.select(count)] ?? 'инструмента'}`,
  },
  contact: {
    title: 'Новое сообщение',
    to: 'Кому',
    name: 'Имя',
    namePlaceholder: 'Ваше имя',
    from: 'От',
    fromPlaceholder: 'your@email.com',
    subject: 'Тема',
    subjectPlaceholder: 'Давайте поработаем вместе',
    message: 'Сообщение',
    messagePlaceholder: 'Привет, Артур, …',
    send: 'Отправить',
    sending: 'Отправляю…',
    success: 'Сообщение отправлено. Отвечу на вашу почту.',
    error: 'Не удалось отправить. Попробуйте ещё раз.',
  },
  notFound: {
    title: 'Страница не найдена',
    back: 'Вернуться на рабочий стол',
  },
  chat: {
    previousChats: 'Предыдущие чаты',
    history: 'история',
    newChat: 'Новый чат',
    newChatShort: 'новый',
    model: 'AI-модель',
    historyTitle: 'Предыдущие чаты',
    noHistory: 'Предыдущих чатов нет',
    note: 'этот терминал - AI. спросите его о чём угодно',
    enter: 'Enter',
    stop: 'Остановить генерацию',
    stopShort: 'Стоп',
    noResponse: 'Нет ответа',
    stopped: 'Генерация остановлена.',
    openWindow: 'открыть',
    try: 'попробуйте:',
    shortcuts: [
      { label: 'стек', question: chatSuggestions.ru[0] },
      { label: 'опыт', question: chatSuggestions.ru[1] },
      { label: 'предложения', question: chatSuggestions.ru[2] },
      { label: 'контакты', question: 'Как с тобой связаться?' },
    ],
    questions: [
      'Что он строил в UITOP?',
      'Как он сократил время запросов на 35%?',
      'Открыт ли он к предложениям?',
      'В чём он сильнее всего?',
    ],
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
