export type RubricId =
  | "fed"
  | "news"
  | "sport"
  | "cinema"
  | "kids"
  | "music"
  | "doc"
  | "region"
  | "night";

export type Scene =
  | "news"
  | "sport"
  | "cinema"
  | "kids"
  | "music"
  | "doc"
  | "nature"
  | "region"
  | "talk"
  | "night"
  | "file";

export type ProfileId = "main" | "kids" | "adult";
export type AccentId = "amber" | "teal" | "crimson" | "paper";

export type Channel = {
  id: string;
  num: number;
  name: string;
  rubric: string;
  scene: Scene;
  adult?: boolean;
  group?: string;
  logo?: string;
  url?: string;
  tvgId?: string;
  tvgName?: string;
  guide?: { title: string; start: number; end: number }[];
  shows: { title: string; minutes: number }[];
};

export type Slot = {
  title: string;
  start: number;
  end: number;
  state: "past" | "current" | "future";
  archived: boolean;
};

const show = (pairs: [string, number][]) => pairs.map(([title, minutes]) => ({ title, minutes }));

function channel(
  num: number,
  name: string,
  rubric: RubricId,
  scene: Scene,
  pairs: [string, number][],
  adult = false,
): Channel {
  return {
    id: `c${num}`,
    num,
    name,
    rubric,
    scene,
    adult: adult || undefined,
    shows: show(pairs),
  };
}

export const RUBRICS: { id: string; label: string }[] = [
  { id: "all", label: "Все" },
  { id: "fav", label: "Избранное" },
  { id: "fed", label: "Федеральные" },
  { id: "news", label: "Новости" },
  { id: "sport", label: "Спорт" },
  { id: "cinema", label: "Кино" },
  { id: "kids", label: "Детям" },
  { id: "music", label: "Музыка" },
  { id: "doc", label: "Наука" },
  { id: "region", label: "Регион" },
  { id: "night", label: "Ночной" },
];

export const HOME = [
  { id: "tv", label: "ТВ", desc: "Каналы, программа и архив" },
  { id: "media", label: "Плеер", desc: "USB, домашняя сеть и DLNA" },
  { id: "apps", label: "Приложения", desc: "Полки онлайн-видео" },
  { id: "profile", label: "Профиль", desc: "Кто смотрит и цвет интерфейса" },
] as const;

export const ACCENTS: { id: AccentId; label: string }[] = [
  { id: "amber", label: "Янтарь" },
  { id: "teal", label: "Бирюза" },
  { id: "crimson", label: "Киноварь" },
  { id: "paper", label: "Бумага" },
];

export const PROFILES: { id: ProfileId; label: string; note: string }[] = [
  { id: "main", label: "Основной", note: "Весь пакет, кроме ночного" },
  { id: "kids", label: "Детский", note: "Только детские и музыка" },
  { id: "adult", label: "18+", note: "Ночные каналы по PIN" },
];

export const EPG_PAST = 4;
export const EPG_FUTURE = 6;

export const CITIES = ["Симферополь", "Ялта", "Керчь", "Евпатория", "Белогорск", "Феодосия"];

export const TICKER = [
  "Прямое включение с набережной",
  "Ветер ослабеет к вечеру",
  "В студии — гости из театра",
  "Расписание парома уточняется",
  "Новый выпуск «Итогов» в 21:00",
  "На рынке сегодня ярмарка мёда",
];

export const CHANNELS: Channel[] = [
  channel(1, "Эфир 1", "fed", "talk", [
    ["Доброе утро, эфир", 50],
    ["Большой гость", 45],
    ["Сериал «Двор». 12 серия", 48],
    ["Кухня региона", 35],
    ["Вечерний выпуск", 40],
    ["Ток-шоу «Прямо»", 55],
    ["Телекино", 95],
    ["Ночной разговор", 40],
  ]),
  channel(2, "Волна", "fed", "news", [
    ["Новости часа", 25],
    ["Интервью дня", 30],
    ["Экономика просто", 25],
    ["Спецрепортаж", 40],
    ["Итоги дня", 35],
    ["Погода и дороги", 15],
    ["Ночной выпуск", 20],
    ["Утренняя сводка", 40],
  ]),
  channel(3, "Культура+", "fed", "cinema", [
    ["Театр: «Письмо»", 80],
    ["Документальный портрет", 50],
    ["Концерт в филармонии", 70],
    ["Час поэзии", 25],
    ["Киноклассика", 100],
    ["Мастерская", 40],
    ["Ночной сеанс", 90],
    ["Утренние чтения", 30],
  ]),
  channel(4, "Домашний экран", "fed", "talk", [
    ["Утро на кухне", 40],
    ["Сериал «Соседи»", 44],
    ["Дачный час", 35],
    ["Семейный врач", 30],
    ["Вечерний сериал", 48],
    ["Ток-шоу «Стол»", 50],
    ["Кино для своих", 100],
    ["Тихий эфир", 30],
  ]),
  channel(5, "Новости 24", "news", "news", [
    ["Новости часа", 20],
    ["Лента", 20],
    ["Эфир из студии", 30],
    ["Разбор", 25],
    ["Итоги", 30],
    ["Ночь. Короткая", 15],
    ["Утро. Главное", 35],
    ["Прямая линия", 40],
  ]),
  channel(6, "Сводка", "news", "news", [
    ["Сводка часа", 15],
    ["Регион", 20],
    ["Экономический блок", 20],
    ["Мир коротко", 15],
    ["Вечерняя сводка", 25],
    ["Ночная лента", 20],
    ["Утренний разворот", 30],
    ["Интервью", 25],
  ]),
  channel(7, "Погода", "news", "nature", [
    ["Прогноз на сутки", 20],
    ["Море и ветер", 15],
    ["Дорожная обстановка", 15],
    ["Карта осадков", 20],
    ["Вечерний прогноз", 20],
    ["Ночные температуры", 15],
    ["Утренний брифинг", 25],
    ["Сезон", 30],
  ]),
  channel(8, "Спорт 1", "sport", "sport", [
    ["Новости спорта", 20],
    ["Футбол. Прямая трансляция", 110],
    ["Обзор тура", 35],
    ["Пресс-конференция", 25],
    ["Баскетбол", 90],
    ["Тренировка", 40],
    ["Ночной повтор", 100],
    ["Утренняя зарядка", 30],
  ]),
  channel(9, "Матч дня", "sport", "sport", [
    ["Студия перед матчем", 30],
    ["Футбол. Прямой эфир", 105],
    ["Разбор голов", 25],
    ["Бокс. Вечер", 70],
    ["Настольный теннис", 50],
    ["Обзор дня", 30],
    ["Ночной спорт", 40],
    ["Утро чемпиона", 25],
  ]),
  channel(10, "Арена", "sport", "sport", [
    ["Разминка", 20],
    ["Волейбол", 80],
    ["Интервью с тренером", 25],
    ["Лёгкая атлетика", 45],
    ["Единоборства", 60],
    ["Хроника тура", 30],
    ["Повтор вечера", 90],
    ["Спортивное утро", 25],
  ]),
  channel(11, "Кинохит", "cinema", "cinema", [
    ["«Тихая бухта»", 102],
    ["«Последний паром»", 96],
    ["Короткий метр", 28],
    ["«Дом на ветру»", 110],
    ["Интервью с режиссёром", 20],
    ["«Северный гость»", 98],
    ["Ночной сеанс", 104],
    ["Утренний повтор", 90],
  ]),
  channel(12, "Киносемья", "cinema", "cinema", [
    ["«Письмо в декабре»", 94],
    ["«Двое на перроне»", 100],
    ["Мульт для всех", 70],
    ["«Соль и мёд»", 92],
    ["Семейный клуб", 30],
    ["«Дорога домой»", 105],
    ["Вечерний фильм", 100],
    ["Доброе кино", 80],
  ]),
  channel(13, "Премьера", "cinema", "cinema", [
    ["Анонс недели", 15],
    ["«Ночь коротких теней»", 108],
    ["За кадром", 25],
    ["«Стеклянный причал»", 112],
    ["Короткометражки", 40],
    ["«Тихий рейс»", 99],
    ["Полночный показ", 115],
    ["Повтор премьеры", 108],
  ]),
  channel(14, "Детский", "kids", "kids", [
    ["«Облачный поезд»", 20],
    ["«Кот Маяк»", 15],
    ["Песни у окна", 15],
    ["«Бумажный город»", 20],
    ["Мастерская", 20],
    ["Сказка на ночь", 15],
    ["Утренний круг", 25],
    ["Загадки двора", 15],
  ]),
  channel(15, "Мульт", "kids", "kids", [
    ["Серия 1. Маяк", 12],
    ["Серия 2. Паром", 12],
    ["Серия 3. Сад", 12],
    ["Серия 4. Ветер", 12],
    ["Поём вместе", 15],
    ["Спокойной ночи", 12],
    ["Утренний блок", 24],
    ["Любимые серии", 20],
  ]),
  channel(16, "Музыка", "music", "music", [
    ["Утренний плейлист", 40],
    ["Живой концерт", 55],
    ["Джаз без спешки", 45],
    ["Хиты часа", 30],
    ["Акустика", 40],
    ["Ночной микс", 50],
    ["Премьера клипа", 20],
    ["Караоке-час", 35],
  ]),
  channel(17, "Хит-линия", "music", "music", [
    ["Линия утра", 30],
    ["Заявки слушателей", 40],
    ["Концерт недели", 60],
    ["Тихий час", 30],
    ["Танцевальный блок", 45],
    ["Ночной эфир", 50],
    ["Акустический сет", 35],
    ["Разбор песни", 25],
  ]),
  channel(18, "Природа", "doc", "nature", [
    ["Степи на рассвете", 40],
    ["Подводные сады", 45],
    ["Птицы лимана", 35],
    ["Ночное небо", 30],
    ["Лес после дождя", 40],
    ["Река зимой", 35],
    ["Повтор дня", 45],
    ["Утро в заповеднике", 30],
  ]),
  channel(19, "История", "doc", "doc", [
    ["Как устроен маяк", 40],
    ["История соли", 35],
    ["Архив экспедиции", 45],
    ["Мастера керамики", 30],
    ["Старый город", 40],
    ["Письма века", 35],
    ["Ночная лекция", 50],
    ["Утренний архив", 30],
  ]),
  channel(20, "Путешествия", "doc", "nature", [
    ["Дорога на юг", 45],
    ["Один день в порту", 35],
    ["Горные тропы", 40],
    ["Кухня по пути", 30],
    ["Ночная электричка", 35],
    ["Берег без карты", 40],
    ["Повтор маршрута", 45],
    ["Сборы", 25],
  ]),
  channel(21, "Крым 24", "region", "region", [
    ["Город проснулся", 30],
    ["Маршруты выходного", 25],
    ["Море и причалы", 30],
    ["Афиша", 20],
    ["Вечерний Крым", 35],
    ["Новости полуострова", 20],
    ["Ночной город", 25],
    ["Утренняя студия", 40],
  ]),
  channel(22, "Белая гора", "region", "region", [
    ["Белогорск сегодня", 25],
    ["Рынок и ярмарка", 20],
    ["Сельский час", 30],
    ["Школьный дневник", 20],
    ["Вечер во дворе", 25],
    ["Дороги района", 20],
    ["Тихий повтор", 30],
    ["Утро долины", 25],
  ]),
  channel(23, "Ночной 1", "night", "night", [
    ["Ночной эфир", 40],
    ["Городские огни", 30],
    ["Разговоры", 45],
    ["Музыкальный нон-стоп", 60],
    ["Архив концертов", 50],
    ["После полуночи", 40],
    ["Тихий канал", 35],
    ["Рассвет", 25],
  ], true),
  channel(24, "Кино 18", "night", "cinema", [
    ["Кино после полуночи", 100],
    ["Короткий разговор", 20],
    ["Второй сеанс", 105],
    ["Архивная лента", 95],
    ["Ночной анонс", 15],
    ["Третий сеанс", 110],
    ["Повтор", 100],
    ["Ранний показ", 90],
  ], true),
];

export const MEDIA = [
  {
    id: "usb",
    name: "USB · Флешка",
    files: [
      { title: "Отпуск. Бухта.mp4", minutes: 14 },
      { title: "День рождения.mp4", minutes: 8 },
      { title: "Концерт в зале.mkv", minutes: 62 },
      { title: "Дрон. Побережье.mp4", minutes: 6 },
    ],
  },
  {
    id: "smb",
    name: "Сеть · Гостиная",
    files: [
      { title: "Семейный архив / 2019", minutes: 40 },
      { title: "Репетиция.wav.mp4", minutes: 22 },
      { title: "Урок. Камера 2.mp4", minutes: 35 },
    ],
  },
  {
    id: "dlna",
    name: "DLNA · Сервер",
    files: [
      { title: "Документальный черновик", minutes: 48 },
      { title: "Интервью. Дубль 3", minutes: 27 },
      { title: "Титры и заставки", minutes: 4 },
      { title: "Запись эфира 12 марта", minutes: 90 },
    ],
  },
] as const;

export const APPS = [
  {
    id: "tube",
    name: "YouTube",
    note: "Демо-полка, без входа в сервис",
    items: [
      { title: "Как собирают маяк", note: "Наука · 18 мин", minutes: 18 },
      { title: "Утро на рынке", note: "Влог · 11 мин", minutes: 11 },
      { title: "Живой звук во дворе", note: "Музыка · 7 мин", minutes: 7 },
      { title: "Разбор футбольного тура", note: "Спорт · 16 мин", minutes: 16 },
    ],
  },
  {
    id: "megogo",
    name: "Megogo",
    note: "Демо-полка, без входа в сервис",
    items: [
      { title: "Сериал «Двор». Пилот", note: "Сериал · 44 мин", minutes: 44 },
      { title: "Мульт «Кот Маяк»", note: "Детям · 12 мин", minutes: 12 },
      { title: "Концерт на лестнице", note: "Музыка · 36 мин", minutes: 36 },
    ],
  },
  {
    id: "ivi",
    name: "IVI",
    note: "Демо-полка, без входа в сервис",
    items: [
      { title: "«Тихая бухта»", note: "Фильм · 102 мин", minutes: 102 },
      { title: "«Соль и мёд»", note: "Фильм · 92 мин", minutes: 92 },
      { title: "Документальный портрет", note: "Док · 50 мин", minutes: 50 },
    ],
  },
  {
    id: "kp",
    name: "Кинопоиск",
    note: "Демо-полка, без входа в сервис",
    items: [
      { title: "Подборка недели", note: "Обзор · 9 мин", minutes: 9 },
      { title: "«Последний паром»", note: "Фильм · 96 мин", minutes: 96 },
      { title: "Интервью с режиссёром", note: "Видео · 14 мин", minutes: 14 },
    ],
  },
] as const;

export function channelById(id: string) {
  return getCatalog().find((c) => c.id === id) ?? getCatalog()[0];
}

let catalog: Channel[] = CHANNELS;
let playlistMode = false;

export function getCatalog() {
  return catalog;
}

export function isPlaylist() {
  return playlistMode;
}

export function setCatalog(channels: Channel[], fromPlaylist: boolean) {
  catalog = channels.length ? channels : CHANNELS;
  playlistMode = fromPlaylist && channels.length > 0;
}

export function applyGuide(guide: Map<string, { title: string; start: number; end: number }[]>) {
  let matched = 0;
  catalog = catalog.map((channel) => {
    const found =
      guide.get(normKey(channel.tvgId)) ??
      guide.get(normKey(channel.tvgName)) ??
      guide.get(normKey(channel.name));
    if (!found?.length) return channel;
    matched += 1;
    return { ...channel, guide: found };
  });
  return matched;
}

export function normKey(value: string | undefined) {
  return (value ?? "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^a-z0-9а-я]+/gi, "");
}

export function allowed(channel: Channel, profile: ProfileId) {
  if (channel.adult) return profile === "adult";
  if (profile === "kids") {
    return channel.rubric === "kids" || channel.rubric === "music" || /дет|мульт|kids|music|музык/i.test(`${channel.group ?? ""} ${channel.name}`);
  }
  if (profile === "main" && channel.rubric === "night") return false;
  return true;
}

export function visibleRubrics(profile: ProfileId) {
  if (!playlistMode) {
    return RUBRICS.filter((r) => {
      if (r.id === "night") return profile === "adult";
      if (profile === "kids") return r.id === "all" || r.id === "fav" || r.id === "kids" || r.id === "music";
      return true;
    });
  }
  const seen: { id: string; label: string }[] = [];
  const have = new Set<string>();
  for (const channel of catalog) {
    if (!allowed(channel, profile) || have.has(channel.rubric)) continue;
    have.add(channel.rubric);
    seen.push({ id: channel.rubric, label: channel.group || channel.rubric });
  }
  return [{ id: "all", label: "Все" }, { id: "fav", label: "Избранное" }, ...seen];
}

export function visibleChannels(rubricId: string, profile: ProfileId, favorites: string[]) {
  return getCatalog().filter((c) => {
    if (!allowed(c, profile)) return false;
    if (rubricId === "all") return true;
    if (rubricId === "fav") return favorites.includes(c.id);
    return c.rubric === rubricId;
  });
}

export function epgWindow(channel: Channel, now: number): Slot[] {
  if (channel.guide?.length) {
    const items = channel.guide;
    let idx = items.findIndex((item) => now >= item.start && now < item.end);
    if (idx < 0) idx = items.findIndex((item) => item.start > now);
    if (idx < 0) idx = items.length - 1;
    const from = Math.max(0, idx - EPG_PAST);
    const to = Math.min(items.length, idx + EPG_FUTURE + 1);
    return items.slice(from, to).map((item) => makeSlot(item.title, item.start, item.end, now));
  }
  const shows = channel.shows.length ? channel.shows : [{ title: "Прямой эфир", minutes: 24 * 60 }];
  const cycle = shows.reduce((sum, item) => sum + item.minutes, 0);
  const origin = Date.UTC(2026, 0, 1);
  let mins = Math.floor((now - origin) / 60000);
  mins = ((mins % cycle) + cycle) % cycle;
  let acc = 0;
  let idx = 0;
  for (let i = 0; i < shows.length; i++) {
    if (mins < acc + shows[i].minutes) {
      idx = i;
      break;
    }
    acc += shows[i].minutes;
  }
  const into = mins - acc;
  let start = now - into * 60000;
  const slots: Slot[] = [];
  let cursor = idx;
  let cursorStart = start;
  for (let n = 0; n < EPG_PAST; n++) {
    cursor = (cursor - 1 + shows.length) % shows.length;
    const dur = shows[cursor].minutes * 60000;
    cursorStart -= dur;
    slots.unshift(makeSlot(shows[cursor].title, cursorStart, cursorStart + dur, now));
  }
  cursor = idx;
  cursorStart = start;
  for (let n = 0; n <= EPG_FUTURE; n++) {
    const dur = shows[cursor].minutes * 60000;
    slots.push(makeSlot(shows[cursor].title, cursorStart, cursorStart + dur, now));
    cursorStart += dur;
    cursor = (cursor + 1) % shows.length;
  }
  return slots;
}

function makeSlot(title: string, start: number, end: number, now: number): Slot {
  const state = now >= end ? "past" : now < start ? "future" : "current";
  return { title, start, end, state, archived: state === "past" };
}

export function formatHM(ts: number) {
  return new Date(ts).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}

export function formatDay(ts: number) {
  return new Date(ts).toLocaleDateString("ru-RU", { weekday: "short", day: "numeric", month: "short" });
}

export function formatDuration(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`;
}

export function padNum(num: number) {
  return String(num).padStart(3, "0");
}

export function profileLabel(id: ProfileId) {
  return PROFILES.find((p) => p.id === id)?.label ?? id;
}
