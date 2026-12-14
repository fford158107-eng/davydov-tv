import { setCatalog, type Channel, type RubricId, type Scene } from "./data";

export const DEFAULT_PLAYLIST = "http://tv.davydov.net.ru/tv.m3u";

const PREFS_KEY = "davydov-playlist";
const FILE_LIMIT = 350_000;

export type PlaylistPrefs = {
  url: string;
  saved: string[];
  source: "url" | "file";
  fileName?: string;
  fileText?: string;
};

export function loadPlaylistPrefs(): PlaylistPrefs {
  const empty: PlaylistPrefs = { url: DEFAULT_PLAYLIST, saved: [DEFAULT_PLAYLIST], source: "url" };
  if (typeof localStorage === "undefined") return empty;
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return empty;
    const data = JSON.parse(raw) as Partial<PlaylistPrefs>;
    const saved = Array.isArray(data.saved) ? data.saved.filter((item) => typeof item === "string" && item.trim()) : [];
    const url = typeof data.url === "string" && data.url.trim() ? data.url.trim() : DEFAULT_PLAYLIST;
    return {
      url,
      saved: [url, ...saved.filter((item) => item !== url)].slice(0, 8),
      source: data.source === "file" ? "file" : "url",
      fileName: typeof data.fileName === "string" ? data.fileName : undefined,
      fileText: typeof data.fileText === "string" ? data.fileText : undefined,
    };
  } catch {
    return empty;
  }
}

export function savePlaylistPrefs(prefs: PlaylistPrefs) {
  const fileText = prefs.fileText && prefs.fileText.length <= FILE_LIMIT ? prefs.fileText : undefined;
  localStorage.setItem(
    PREFS_KEY,
    JSON.stringify({ ...prefs, fileText, saved: prefs.saved.slice(0, 8) }),
  );
}

export async function fetchPlaylistText(url: string): Promise<string> {
  const target = url.trim();
  if (!/^https?:\/\//i.test(target)) throw new Error("Нужен адрес http или https");
  let serverError = "";
  try {
    const res = await fetch(`/api/playlist?url=${encodeURIComponent(target)}`);
    const text = await res.text();
    if (res.ok && text.trim()) return text;
    serverError = text.trim() || `Сервер ответил ${res.status}`;
  } catch {
    serverError = "Прокси недоступен";
  }
  try {
    const res = await fetch(target);
    const text = await res.text();
    if (!res.ok || !text.trim()) throw new Error(serverError || `Плейлист не открылся (${res.status})`);
    return text;
  } catch {
    throw new Error(serverError || "Плейлист не открылся");
  }
}

export function adoptPlaylist(channels: Channel[]) {
  if (!channels.length) throw new Error("В плейлисте нет каналов");
  setCatalog(channels, true);
  return channels;
}

export function parseM3u(text: string): Channel[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const channels: Channel[] = [];
  let pending: { name: string; group: string; logo?: string; tvgId?: string; tvgName?: string; adult: boolean } | null = null;
  let extGroup = "";

  const push = (url: string) => {
    const clean = url.trim();
    if (!/^https?:\/\//i.test(clean)) {
      pending = null;
      return;
    }
    const meta = pending;
    pending = null;
    const group = (meta?.group || extGroup || "Каналы").trim() || "Каналы";
    const name = (meta?.name || nameFromUrl(clean)).trim() || `Канал ${channels.length + 1}`;
    const adult = meta?.adult || isAdult(`${group} ${name}`);
    const rubric = rubricId(group, adult);
    channels.push({
      id: channelId(clean),
      num: channels.length + 1,
      name,
      rubric,
      scene: sceneFor(`${group} ${name}`),
      adult: adult || undefined,
      group,
      logo: meta?.logo,
      url: clean,
      tvgId: meta?.tvgId,
      tvgName: meta?.tvgName,
      shows: [{ title: "Прямой эфир", minutes: 24 * 60 }],
    });
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#EXTGRP:")) {
      extGroup = line.slice("#EXTGRP:".length).trim();
      continue;
    }
    if (line.startsWith("#EXTINF:")) {
      pending = readInf(line);
      continue;
    }
    if (line.startsWith("#")) continue;
    push(line);
    if (channels.length >= 2000) break;
  }

  return channels;
}

function readInf(line: string) {
  const comma = line.indexOf(",");
  const meta = comma === -1 ? line : line.slice(0, comma);
  const title = comma === -1 ? "" : line.slice(comma + 1).trim();
  const attrs: Record<string, string> = {};
  for (const match of meta.matchAll(/([\w-]+)="([^"]*)"/g)) attrs[match[1].toLowerCase()] = match[2];
  const group = attrs["group-title"] || "";
  const name = title || attrs["tvg-name"] || "";
  return {
    name,
    group,
    logo: attrs["tvg-logo"] || undefined,
    tvgId: attrs["tvg-id"] || undefined,
    tvgName: attrs["tvg-name"] || undefined,
    adult: isAdult(`${group} ${name}`),
  };
}

export function epgSources(text: string, playlistUrl: string) {
  const found: string[] = [];
  const head = text.slice(0, 4000);
  for (const match of head.matchAll(/(?:url-tvg|x-tvg-url|tvg-url)="([^"]+)"/gi)) {
    for (const part of match[1].split(",")) {
      const url = part.trim();
      if (/^https?:\/\//i.test(url)) found.push(url);
    }
  }
  try {
    const base = new URL(playlistUrl);
    const xml = playlistUrl.replace(/\.m3u8?(\?.*)?$/i, ".xml$1");
    if (xml !== playlistUrl) found.push(xml);
    found.push(new URL("epg.xml", base).href);
    found.push(new URL("xmltv.xml", base).href);
  } catch {
    // a file playlist has no address to guess from
  }
  return [...new Set(found)].slice(0, 4);
}

function isAdult(text: string) {
  return /(?:18\s*\+|xxx|adult|эрот|порно|porn)/i.test(text);
}

function rubricId(group: string, adult: boolean): RubricId {
  if (adult) return "night";
  const known = knownRubric(group);
  if (known) return known;
  const slug = group
    .toLowerCase()
    .replace(/[^a-z0-9а-яё]+/gi, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  const id = slug || "other";
  if (id === "all" || id === "fav") return "fed";
  return id as RubricId;
}

function knownRubric(group: string): RubricId | null {
  const text = group.toLowerCase();
  if (/дет|kids|мульт/.test(text)) return "kids";
  if (/музык|music/.test(text)) return "music";
  if (/спорт|sport/.test(text)) return "sport";
  if (/кино|film|cinema|сериал/.test(text)) return "cinema";
  if (/новост|news/.test(text)) return "news";
  if (/наук|doc|познав/.test(text)) return "doc";
  if (/регион|крым|местн/.test(text)) return "region";
  if (/федер/.test(text)) return "fed";
  return null;
}

function sceneFor(text: string): Scene {
  const value = text.toLowerCase();
  if (/(?:18\s*\+|xxx|эрот|порно)/.test(value)) return "night";
  if (/дет|мульт|kids/.test(value)) return "kids";
  if (/музык|music/.test(value)) return "music";
  if (/спорт|sport/.test(value)) return "sport";
  if (/кино|cinema|film/.test(value)) return "cinema";
  if (/новост|news/.test(value)) return "news";
  if (/наук|doc/.test(value)) return "doc";
  if (/природ|nature/.test(value)) return "nature";
  if (/регион|крым/.test(value)) return "region";
  return "talk";
}

function nameFromUrl(url: string) {
  try {
    const path = new URL(url).pathname.split("/").filter(Boolean).pop() ?? "";
    return decodeURIComponent(path).replace(/\.(m3u8?|ts|mp4)$/i, "") || "Канал";
  } catch {
    return "Канал";
  }
}

function channelId(url: string) {
  let hash = 2166136261;
  for (let i = 0; i < url.length; i++) {
    hash ^= url.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `u${(hash >>> 0).toString(36)}`;
}
