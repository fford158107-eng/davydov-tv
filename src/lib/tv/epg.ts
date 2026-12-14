import { applyGuide, normKey } from "./data";
import { epgSources } from "./playlist";

type Programme = { title: string; start: number; end: number };

export async function loadEpg(text: string, playlistUrl: string) {
  const sources = epgSources(text, playlistUrl);
  for (const source of sources) {
    try {
      const xml = await fetchText(source);
      if (!xml.includes("<programme") && !xml.includes("<channel")) continue;
      const guide = parseXmltv(xml);
      if (!guide.size) continue;
      const matched = applyGuide(guide);
      if (matched > 0) return matched;
    } catch {
      // try the next source
    }
  }
  return 0;
}

async function fetchText(url: string) {
  try {
    const res = await fetch(`/api/text?url=${encodeURIComponent(url)}`);
    const text = await res.text();
    if (res.ok && text.includes("<")) return text;
  } catch {
    // direct fetch below
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(String(res.status));
  return res.text();
}

function parseXmltv(xml: string) {
  const names = new Map<string, string>();
  for (const match of xml.matchAll(/<channel\b([^>]*)>([\s\S]*?)<\/channel>/gi)) {
    const id = attr(match[1], "id");
    const display = match[2].match(/<display-name[^>]*>([\s\S]*?)<\/display-name>/i)?.[1] ?? "";
    if (id) names.set(id, decode(display));
  }
  const now = Date.now();
  const from = now - 12 * 60 * 60 * 1000;
  const to = now + 36 * 60 * 60 * 1000;
  const guide = new Map<string, Programme[]>();
  const put = (key: string | undefined, item: Programme) => {
    const id = normKey(key);
    if (!id) return;
    const list = guide.get(id) ?? [];
    list.push(item);
    guide.set(id, list);
  };
  for (const match of xml.matchAll(/<programme\b([^>]*)>([\s\S]*?)<\/programme>/gi)) {
    const start = xmltvTime(attr(match[1], "start"));
    const end = xmltvTime(attr(match[1], "stop"));
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= from || start >= to) continue;
    const title = decode(match[2].match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").trim();
    if (!title) continue;
    const channel = attr(match[1], "channel");
    const item = { title, start, end };
    put(channel, item);
    put(names.get(channel), item);
  }
  for (const [key, list] of guide) {
    list.sort((a, b) => a.start - b.start);
    guide.set(key, list);
  }
  return guide;
}

function attr(source: string, name: string) {
  return source.match(new RegExp(`${name}="([^"]*)"`, "i"))?.[1] ?? "";
}

function decode(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/"/g, '"')
    .replace(/&#39;|'/g, "'")
    .replace(/<[^>]+>/g, "")
    .trim();
}

function xmltvTime(value: string) {
  const match = value.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(?:\s*([+-]\d{4}))?/);
  if (!match) return Number.NaN;
  const zone = match[7] ? `${match[7].slice(0, 3)}:${match[7].slice(3)}` : "Z";
  return Date.parse(`${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}${zone}`);
}
