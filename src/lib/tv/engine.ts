import {
  ACCENTS,
  APPS,
  EPG_FUTURE,
  EPG_PAST,
  HOME,
  MEDIA,
  type AccentId,
  type ProfileId,
  allowed,
  channelById,
  epgWindow,
  getCatalog,
  visibleChannels,
  visibleRubrics,
} from "./data";

export type SectionId = "home" | "tv" | "media" | "apps" | "profile";
export type Zone =
  | "home"
  | "back"
  | "rubric"
  | "channel"
  | "epg"
  | "player"
  | "media-source"
  | "media-file"
  | "apps"
  | "app-item"
  | "profile";

export type PlayerId = "builtin" | "ijk" | "system";

export type Playback = {
  kind: "archive" | "file" | "app";
  title: string;
  kicker: string;
  duration: number;
  position: number;
  paused: boolean;
  channelId?: string;
};

export type Osd = { kind: "tune" | "hint"; text?: string; until: number };

export type PinMode = "create" | "confirm" | "unlock" | null;

export type State = {
  section: SectionId;
  watching: boolean;
  zone: Zone;
  homeIndex: number;
  rubricId: string;
  channelId: string;
  epgIndex: number;
  volume: number;
  muted: boolean;
  volumeUntil: number;
  accent: AccentId;
  profile: ProfileId;
  pin: string | null;
  pinMode: PinMode;
  pinEntry: string;
  pinDraft: string;
  favorites: string[];
  player: PlayerId;
  mediaSource: number;
  mediaFile: number;
  appIndex: number;
  appItem: number;
  appQuery: string;
  profileIndex: number;
  playback: Playback | null;
  osd: Osd | null;
  digits: string;
  digitsAt: number;
};

export type Dir = "up" | "down" | "left" | "right";

const EPG_MAX = EPG_PAST + EPG_FUTURE;

export const initialState: State = {
  section: "tv",
  watching: false,
  zone: "channel",
  homeIndex: 0,
  rubricId: "all",
  channelId: "c1",
  epgIndex: EPG_PAST,
  volume: 70,
  muted: false,
  volumeUntil: 0,
  accent: "amber",
  profile: "main",
  pin: null,
  pinMode: null,
  pinEntry: "",
  pinDraft: "",
  favorites: [],
  player: "ijk",
  mediaSource: 0,
  mediaFile: 0,
  appIndex: 0,
  appItem: 0,
  appQuery: "",
  profileIndex: 0,
  playback: null,
  osd: null,
  digits: "",
  digitsAt: 0,
};

const STORAGE_KEY = "efir-portal-v1";

export function loadPersisted(): Partial<State> | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<State>;
    return data;
  } catch {
    return null;
  }
}

export function persistSlice(s: State) {
  const slice = {
    rubricId: s.rubricId,
    channelId: s.channelId,
    volume: s.volume,
    muted: s.muted,
    accent: s.accent,
    profile: s.profile,
    pin: s.pin,
    favorites: s.favorites,
    player: s.player,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(slice));
}

export function applyPersisted(s: State, data: Partial<State>): State {
  const accent = ACCENTS.some((a) => a.id === data.accent) ? data.accent! : s.accent;
  const profile: ProfileId =
    data.profile === "kids" || data.profile === "adult" || data.profile === "main" ? data.profile : s.profile;
  const channelId = getCatalog().some((c) => c.id === data.channelId) ? data.channelId! : s.channelId;
  return normalize({
    ...s,
    accent,
    profile,
    channelId,
    rubricId: typeof data.rubricId === "string" ? data.rubricId : s.rubricId,
    volume: typeof data.volume === "number" ? clamp(data.volume, 100) : s.volume,
    muted: Boolean(data.muted),
    pin: typeof data.pin === "string" && data.pin.length === 4 ? data.pin : null,
    favorites: Array.isArray(data.favorites) ? data.favorites.filter((id) => typeof id === "string") : [],
    player: data.player === "system" || data.player === "ijk" || data.player === "builtin" ? data.player : "ijk",
  });
}

function clamp(n: number, max: number) {
  if (max < 0) return 0;
  return Math.max(0, Math.min(max, n));
}

function hint(s: State, text: string, now: number): State {
  return { ...s, osd: { kind: "hint", text, until: now + 2600 } };
}

export function normalize(s: State): State {
  const rubrics = visibleRubrics(s.profile);
  let rubricId = rubrics.some((r) => r.id === s.rubricId) ? s.rubricId : "all";
  const list = visibleChannels(rubricId, s.profile, s.favorites);
  let channelId = s.channelId;
  const current = channelById(channelId);
  if (!allowed(current, s.profile)) {
    channelId = getCatalog().find((c) => allowed(c, s.profile))?.id ?? getCatalog()[0]?.id ?? "c1";
  }
  if (list.length && !list.some((c) => c.id === channelId) && rubricId !== "fav") {
    channelId = list[0].id;
  }
  const sources = MEDIA.length;
  const files = MEDIA[clamp(s.mediaSource, sources - 1)]?.files.length ?? 1;
  const apps = APPS.length;
  const items = filteredAppItems({ ...s, appIndex: clamp(s.appIndex, apps - 1) }).length;
  return {
    ...s,
    rubricId,
    channelId,
    homeIndex: clamp(s.homeIndex, HOME.length - 1),
    epgIndex: clamp(s.epgIndex, EPG_MAX),
    mediaSource: clamp(s.mediaSource, sources - 1),
    mediaFile: clamp(s.mediaFile, Math.max(0, files - 1)),
    appIndex: clamp(s.appIndex, apps - 1),
    appItem: clamp(s.appItem, Math.max(0, items - 1)),
    profileIndex: clamp(s.profileIndex, 4),
    volume: clamp(s.volume, 100),
  };
}

export function filteredAppItems(s: State) {
  const app = APPS[s.appIndex] ?? APPS[0];
  const q = s.appQuery.trim().toLowerCase();
  return app.items.filter((item) => !q || item.title.toLowerCase().includes(q) || item.note.toLowerCase().includes(q));
}

function listOf(s: State) {
  return visibleChannels(s.rubricId, s.profile, s.favorites);
}

function selectChannel(s: State, channelId: string, now: number, announce: boolean): State {
  const channel = getCatalog().find((c) => c.id === channelId);
  if (!channel) return hint({ ...s, digits: "", digitsAt: 0 }, "Нет такого канала", now);
  if (!allowed(channel, s.profile)) return hint({ ...s, digits: "", digitsAt: 0 }, "Недоступно в этом профиле", now);
  const inList = visibleChannels(s.rubricId, s.profile, s.favorites).some((c) => c.id === channelId);
  return normalize({
    ...s,
    channelId,
    rubricId: inList ? s.rubricId : "all",
    epgIndex: EPG_PAST,
    digits: "",
    digitsAt: 0,
    playback: s.watching ? null : s.playback,
    osd: announce ? { kind: "tune", until: now + 4200 } : s.osd,
  });
}

export function move(s: State, dir: Dir, now: number): State {
  if (s.pinMode) return s;
  if (s.section === "home") {
    if (dir === "up") return { ...s, homeIndex: (s.homeIndex + HOME.length - 1) % HOME.length };
    if (dir === "down") return { ...s, homeIndex: (s.homeIndex + 1) % HOME.length };
    return s;
  }
  if (s.watching && !s.playback) {
    if (dir === "up" || dir === "down") return stepChannel(s, dir === "up" ? -1 : 1, now);
    return s;
  }
  if (s.watching && s.playback) {
    if (dir === "left") return seek(s, -30, now);
    if (dir === "right") return seek(s, 30, now);
    if (dir === "up" || dir === "down") {
      return stepChannel({ ...s, playback: null }, dir === "up" ? -1 : 1, now);
    }
    return s;
  }
  if (s.section === "tv") return moveGuide(s, dir);
  return s;
}

function moveGuide(s: State, dir: Dir): State {
  const rubrics = visibleRubrics(s.profile);
  const rIndex = Math.max(0, rubrics.findIndex((r) => r.id === s.rubricId));
  const list = listOf(s);
  const cIndex = Math.max(0, list.findIndex((c) => c.id === s.channelId));

  if (s.zone === "player") {
    if (dir === "left" || dir === "right") return { ...s, player: stepPlayer(s.player, dir === "right" ? 1 : -1) };
    if (dir === "down") return { ...s, zone: "rubric" };
    return s;
  }
  if (s.zone === "back") {
    if (dir === "right" || dir === "down") return { ...s, zone: "rubric" };
    return s;
  }
  if (s.zone === "rubric") {
    if (dir === "left") {
      if (rIndex <= 0) return { ...s, zone: "player" };
      return setRubric(s, rubrics[rIndex - 1].id);
    }
    if (dir === "right") {
      if (rIndex >= rubrics.length - 1) return s;
      return setRubric(s, rubrics[rIndex + 1].id);
    }
    if (dir === "down") return { ...s, zone: list.length ? "channel" : "rubric" };
    if (dir === "up") return { ...s, zone: "player" };
  }
  if (s.zone === "channel") {
    if (dir === "left") return { ...s, zone: "rubric" };
    if (dir === "right") return { ...s, zone: "epg", epgIndex: EPG_PAST };
    if (dir === "up") {
      if (!list.length || cIndex <= 0) return { ...s, zone: "rubric" };
      return normalize({ ...s, channelId: list[cIndex - 1].id, epgIndex: EPG_PAST, playback: null });
    }
    if (dir === "down") {
      if (!list.length || cIndex >= list.length - 1) return s;
      return normalize({ ...s, channelId: list[cIndex + 1].id, epgIndex: EPG_PAST, playback: null });
    }
  }
  if (s.zone === "epg") {
    if (dir === "left") return { ...s, zone: "channel" };
    if (dir === "up") return { ...s, epgIndex: Math.max(0, s.epgIndex - 1), playback: null };
    if (dir === "down") return { ...s, epgIndex: Math.min(EPG_MAX, s.epgIndex + 1), playback: null };
  }
  return s;
}

function setRubric(s: State, rubricId: string): State {
  const list = visibleChannels(rubricId, s.profile, s.favorites);
  const keep = list.some((c) => c.id === s.channelId);
  return normalize({
    ...s,
    zone: "rubric",
    rubricId,
    channelId: keep ? s.channelId : (list[0]?.id ?? s.channelId),
    epgIndex: EPG_PAST,
  });
}

function stepChannel(s: State, delta: number, now: number): State {
  const list = listOf(s);
  if (!list.length) return hint(s, "В этой рубрике пусто", now);
  const idx = list.findIndex((c) => c.id === s.channelId);
  const base = idx < 0 ? 0 : idx;
  const next = list[(base + delta + list.length) % list.length];
  return selectChannel({ ...s, watching: true, section: "tv" }, next.id, now, true);
}

function moveMedia(s: State, dir: Dir): State {
  if (s.zone === "media-file") {
    const count = MEDIA[s.mediaSource].files.length;
    if (dir === "up") return { ...s, mediaFile: Math.max(0, s.mediaFile - 1) };
    if (dir === "down") return { ...s, mediaFile: Math.min(count - 1, s.mediaFile + 1) };
    if (dir === "left") return { ...s, zone: "media-source" };
    return s;
  }
  if (dir === "up") return { ...s, zone: "media-source", mediaSource: Math.max(0, s.mediaSource - 1), mediaFile: 0 };
  if (dir === "down") return { ...s, zone: "media-source", mediaSource: Math.min(MEDIA.length - 1, s.mediaSource + 1), mediaFile: 0 };
  if (dir === "right") return { ...s, zone: "media-file", mediaFile: 0 };
  return s;
}

function moveApps(s: State, dir: Dir): State {
  const items = filteredAppItems(s);
  if (s.zone === "app-item") {
    if (dir === "up") {
      if (s.appItem <= 0) return { ...s, zone: "apps" };
      return { ...s, appItem: s.appItem - 1 };
    }
    if (dir === "down") return { ...s, appItem: Math.min(Math.max(0, items.length - 1), s.appItem + 1) };
    if (dir === "left") return { ...s, zone: "apps", appItem: 0 };
    return s;
  }
  if (dir === "up") return { ...s, zone: "apps", appIndex: Math.max(0, s.appIndex - 1), appItem: 0 };
  if (dir === "down") return { ...s, zone: "apps", appIndex: Math.min(APPS.length - 1, s.appIndex + 1), appItem: 0 };
  if (dir === "right") return items.length ? { ...s, zone: "app-item", appItem: 0 } : s;
  return s;
}

function moveProfile(s: State, dir: Dir): State {
  if (s.profileIndex === 3 && (dir === "left" || dir === "right")) {
    const idx = ACCENTS.findIndex((a) => a.id === s.accent);
    const next = dir === "right" ? (idx + 1) % ACCENTS.length : (idx + ACCENTS.length - 1) % ACCENTS.length;
    return { ...s, accent: ACCENTS[next].id };
  }
  if (dir === "up") return { ...s, profileIndex: Math.max(0, s.profileIndex - 1) };
  if (dir === "down") return { ...s, profileIndex: Math.min(4, s.profileIndex + 1) };
  return s;
}

export function confirm(s: State, now: number): State {
  if (s.pinMode) return s;
  if (s.watching) {
    if (s.playback?.kind === "file") return { ...s, watching: false, section: "media", zone: "media-file" };
    if (s.playback?.kind === "app") return { ...s, watching: false, section: "apps", zone: "app-item" };
    return { ...s, watching: false, section: "tv", zone: s.playback ? "epg" : "channel" };
  }
  if (s.section === "tv") return confirmGuide(s, now);
  return s;
}

function enterHome(s: State): State {
  const item = HOME[s.homeIndex];
  if (item.id === "tv") return { ...s, section: "tv", zone: "channel", watching: false, playback: null };
  if (item.id === "media") return { ...s, section: "media", zone: "media-source", watching: false, playback: null };
  if (item.id === "apps") return { ...s, section: "apps", zone: "apps", watching: false, playback: null, appQuery: "" };
  return { ...s, section: "profile", zone: "profile", watching: false };
}

function confirmGuide(s: State, now: number): State {
  if (s.zone === "back" || s.zone === "player") {
    return hint(s, playerLabel(s.player), now);
  }
  if (s.zone === "rubric") return { ...s, zone: listOf(s).length ? "channel" : "rubric" };
  if (s.zone === "channel") {
    if (!listOf(s).length) return hint(s, "В избранном пока пусто. Клавиша F", now);
    return selectChannel({ ...s, watching: true, section: "tv", playback: null }, s.channelId, now, true);
  }
  const slots = epgWindow(channelById(s.channelId), now);
  return activateEpg(s, s.epgIndex, now, slots);
}

export function activateEpg(s: State, index: number, now: number, slots: { title: string; start: number; end: number; state: string }[]): State {
  const slot = slots[index];
  if (!slot) return s;
  const next = { ...s, epgIndex: index, zone: "epg" as Zone };
  if (slot.state === "future") return hint(next, "Ещё не в эфире", now);
  const channel = channelById(s.channelId);
  if (channel.url && slot.state === "past") return hint(next, "В этом плейлисте нет архива", now);
  if (slot.state === "current") {
    return { ...selectChannel(next, s.channelId, now, true), watching: true, playback: null, section: "tv" };
  }
  return {
    ...next,
    section: "tv",
    watching: true,
    playback: {
      kind: "archive",
      title: slot.title,
      kicker: `Архив · ${channel.name}`,
      duration: Math.max(30, (slot.end - slot.start) / 1000),
      position: 0,
      paused: false,
      channelId: channel.id,
    },
    osd: { kind: "hint", text: `Архив · ${slot.title}`, until: now + 3200 },
  };
}

function confirmMedia(s: State, now: number): State {
  if (s.zone === "media-source") return { ...s, zone: "media-file", mediaFile: 0 };
  const file = MEDIA[s.mediaSource].files[s.mediaFile];
  if (!file) return s;
  return {
    ...s,
    watching: true,
    playback: {
      kind: "file",
      title: file.title,
      kicker: MEDIA[s.mediaSource].name,
      duration: file.minutes * 60,
      position: 0,
      paused: false,
    },
    osd: { kind: "hint", text: file.title, until: now + 2800 },
  };
}

function confirmApps(s: State, now: number): State {
  if (s.zone === "apps") {
    const items = filteredAppItems(s);
    return items.length ? { ...s, zone: "app-item", appItem: 0 } : hint(s, "Ничего не нашлось", now);
  }
  const items = filteredAppItems(s);
  const item = items[s.appItem];
  if (!item) return hint(s, "Ничего не нашлось", now);
  const app = APPS[s.appIndex];
  return {
    ...s,
    watching: true,
    playback: {
      kind: "app",
      title: item.title,
      kicker: app.name,
      duration: item.minutes * 60,
      position: 0,
      paused: false,
    },
    osd: { kind: "hint", text: `${app.name} · ${item.title}`, until: now + 2800 },
  };
}

function confirmProfile(s: State, now: number): State {
  if (s.profileIndex === 0) return setProfile(s, "main", now);
  if (s.profileIndex === 1) return setProfile(s, "kids", now);
  if (s.profileIndex === 2) return setProfile(s, "adult", now);
  if (s.profileIndex === 4) {
    if (!s.pin) return hint(s, "PIN ещё не задан", now);
    return hint({ ...s, pin: null, profile: s.profile === "adult" ? "main" : s.profile }, "PIN сброшен", now);
  }
  return s;
}

function setProfile(s: State, profile: ProfileId, now: number): State {
  if (profile === "adult" && s.profile !== "adult") {
    return { ...s, pinMode: s.pin ? "unlock" : "create", pinEntry: "", pinDraft: "" };
  }
  return normalize(hint({ ...s, profile, pinMode: null }, `Профиль «${profile === "kids" ? "Детский" : "Основной"}»`, now));
}

export function retreat(s: State, now: number): State {
  if (s.pinMode) return { ...s, pinMode: null, pinEntry: "", pinDraft: "" };
  if (s.digits) return { ...s, digits: "", digitsAt: 0 };
  if (s.watching) return { ...s, watching: false, playback: null, section: "tv", zone: "channel" };
  if (s.zone === "epg") return { ...s, zone: "channel" };
  if (s.zone === "channel") return { ...s, zone: "rubric" };
  if (s.zone === "player") return { ...s, zone: "rubric" };
  return hint(s, "Это список каналов", now);
}

export function toggleMenu(s: State): State {
  if (s.pinMode) return s;
  if (s.section === "tv" && s.watching) return { ...s, watching: false, zone: "channel" };
  if (s.section === "tv" && !s.watching) return { ...s, watching: true };
  return { ...s, section: "tv", zone: "channel", watching: false, playback: null };
}

export function pressDigit(s: State, d: string, now: number): State {
  if (s.pinMode) return pinDigit(s, d, now);
  if (s.section !== "tv") return s;
  const digits = (s.digits + d).slice(-3);
  const draft = { ...s, digits, digitsAt: now, osd: { kind: "tune" as const, until: now + 4000 } };
  if (digits.length >= 3) return commitDigits(draft, now);
  return draft;
}

function pinDigit(s: State, d: string, now: number): State {
  if (s.pinEntry.length >= 4) return s;
  const pinEntry = s.pinEntry + d;
  if (pinEntry.length < 4) return { ...s, pinEntry };
  if (s.pinMode === "create") return { ...s, pinMode: "confirm", pinDraft: pinEntry, pinEntry: "" };
  if (s.pinMode === "confirm") {
    if (pinEntry !== s.pinDraft) {
      return hint({ ...s, pinMode: "create", pinEntry: "", pinDraft: "" }, "PIN не совпал. Задайте снова", now);
    }
    return normalize(hint({ ...s, pin: pinEntry, pinMode: null, pinEntry: "", pinDraft: "", profile: "adult" }, "Профиль 18+ включён", now));
  }
  if (pinEntry === s.pin) {
    return normalize(hint({ ...s, pinMode: null, pinEntry: "", profile: "adult" }, "Профиль 18+ включён", now));
  }
  return hint({ ...s, pinEntry: "" }, "Неверный PIN", now);
}

export function pinBackspace(s: State): State {
  if (!s.pinMode) return s;
  return { ...s, pinEntry: s.pinEntry.slice(0, -1) };
}

export function commitDigits(s: State, now: number): State {
  if (!s.digits) return s;
  const num = Number.parseInt(s.digits, 10);
  const channel = getCatalog().find((c) => c.num === num);
  if (!channel) return hint({ ...s, digits: "", digitsAt: 0 }, "Нет такого номера", now);
  return selectChannel({ ...s, section: "tv", watching: true, playback: null }, channel.id, now, true);
}

export function bumpVolume(s: State, delta: number, now: number): State {
  const volume = clamp(s.volume + delta, 100);
  return { ...s, volume, muted: volume === 0 ? true : s.muted && delta < 0, volumeUntil: now + 1800 };
}

export function toggleMute(s: State, now: number): State {
  return { ...s, muted: !s.muted, volumeUntil: now + 1800 };
}

export function toggleFavorite(s: State, now: number): State {
  const id = s.channelId;
  const has = s.favorites.includes(id);
  const favorites = has ? s.favorites.filter((x) => x !== id) : [...s.favorites, id];
  const channel = channelById(id);
  return hint(normalize({ ...s, favorites }), has ? `${channel.name} убран из избранного` : `${channel.name} в избранном`, now);
}

export function seek(s: State, delta: number, now: number): State {
  if (!s.playback) return s;
  const position = Math.max(0, Math.min(s.playback.duration - 0.4, s.playback.position + delta));
  return {
    ...s,
    playback: { ...s.playback, position, paused: false },
    osd: { kind: "hint", text: delta < 0 ? "−30 сек" : "+30 сек", until: now + 1200 },
  };
}

export function togglePause(s: State): State {
  if (!s.playback) return s;
  return { ...s, playback: { ...s.playback, paused: !s.playback.paused } };
}

export function focusChannel(s: State, channelId: string): State {
  return normalize({ ...s, section: "tv", zone: "channel", channelId, epgIndex: EPG_PAST, watching: false, playback: null });
}

export function focusRubric(s: State, rubricId: string): State {
  return setRubric({ ...s, section: "tv", watching: false }, rubricId);
}

export function setPlayer(s: State, player: PlayerId, now: number): State {
  return hint({ ...s, player, zone: "player", section: "tv" }, playerLabel(player), now);
}

function stepPlayer(player: PlayerId, delta: number): PlayerId {
  const order: PlayerId[] = ["builtin", "ijk", "system"];
  const index = Math.max(0, order.indexOf(player));
  return order[(index + delta + order.length) % order.length];
}

function playerLabel(player: PlayerId) {
  if (player === "ijk") return "Плеер IJK";
  if (player === "system") return "Системный плеер";
  return "Встроенный плеер";
}

export function setAccent(s: State, accent: AccentId): State {
  return { ...s, accent, profileIndex: 3 };
}

export function setQuery(s: State, appQuery: string): State {
  return normalize({ ...s, appQuery, appItem: 0, zone: "app-item" });
}

export function tick(s: State, now: number, dt: number): State {
  let next = s;
  if (next.digits && next.digitsAt && now - next.digitsAt >= 1200) next = commitDigits(next, now);
  if (next.osd && now > next.osd.until) next = { ...next, osd: null };
  if (next.volumeUntil && now > next.volumeUntil) next = { ...next, volumeUntil: 0 };
  if (next.playback && next.watching && !next.playback.paused) {
    const position = next.playback.position + dt;
    if (position >= next.playback.duration - 0.05) next = finishPlayback(next, now);
    else next = { ...next, playback: { ...next.playback, position } };
  }
  return next;
}

function finishPlayback(s: State, now: number): State {
  if (s.playback?.kind === "archive") {
    return { ...s, playback: null, watching: true, osd: { kind: "tune", until: now + 3000 } };
  }
  const section = s.playback?.kind === "app" ? "apps" : "media";
  const zone: Zone = section === "apps" ? "app-item" : "media-file";
  return {
    ...s,
    playback: null,
    watching: false,
    section,
    zone,
    osd: { kind: "hint", text: "Воспроизведение завершено", until: now + 2500 },
  };
}

export function goHomeIndex(s: State, index: number): State {
  return enterHome({ ...s, homeIndex: index });
}
