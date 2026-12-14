import { gunzipSync } from "node:zlib";

const UA = "VLC/3.0.20 LibVLC/3.0.20";

export function assertPublicUrl(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Неверный адрес");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Только http или https");
  if (url.username || url.password) throw new Error("Адрес с паролем в ссылке не принимается");
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host === "metadata.google.internal"
  ) {
    throw new Error("Этот адрес закрыт");
  }
  if (url.pathname === "/api/media" || url.pathname === "/api/playlist") throw new Error("Этот адрес закрыт");
  const match = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (match) {
    const a = Number(match[1]);
    const b = Number(match[2]);
    const blocked =
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 192 && b === 168) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 100 && b >= 64 && b <= 127);
    if (blocked) throw new Error("Этот адрес закрыт");
  }
  return url;
}

export async function readPlaylist(raw: string) {
  const url = assertPublicUrl(raw);
  let res: Response;
  try {
    res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
      headers: { "user-agent": UA, accept: "*/*" },
    });
  } catch {
    throw new Error("Плейлист не ответил");
  }
  assertPublicUrl(res.url);
  if (!res.ok) throw new Error(`Плейлист ответил ${res.status}`);
  const text = await res.text();
  if (text.length > 2_000_000) throw new Error("Плейлист слишком большой");
  if (!text.includes("#EXTINF") && !text.includes("#EXTM3U")) throw new Error("Это не плейлист M3U");
  return text;
}

export async function readText(raw: string) {
  const url = assertPublicUrl(raw);
  let res: Response;
  try {
    res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(25000),
      headers: { "user-agent": UA, accept: "*/*" },
    });
  } catch {
    throw new Error("Файл не ответил");
  }
  assertPublicUrl(res.url);
  if (!res.ok) throw new Error(`Файл ответил ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > 25_000_000) throw new Error("Файл слишком большой");
  const data = buf.length > 2 && buf[0] === 0x1f && buf[1] === 0x8b ? gunzipSync(buf) : buf;
  return data.toString("utf8");
}

export async function proxyMedia(request: Request) {
  const incoming = new URL(request.url);
  const raw = incoming.searchParams.get("url");
  if (!raw) return new Response("Нет адреса", { status: 400 });
  let target: URL;
  try {
    target = assertPublicUrl(raw);
  } catch (error) {
    return new Response(error instanceof Error ? error.message : "Адрес закрыт", { status: 400 });
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  let res: Response;
  try {
    res = await fetch(target, {
      redirect: "follow",
      signal: ctrl.signal,
      headers: { "user-agent": UA, accept: "*/*" },
    });
    clearTimeout(timer);
  } catch {
    clearTimeout(timer);
    return new Response("Поток не ответил", { status: 502 });
  }
  try {
    assertPublicUrl(res.url);
  } catch (error) {
    return new Response(error instanceof Error ? error.message : "Адрес закрыт", { status: 502 });
  }
  if (!res.ok || !res.body) return new Response(`Поток ответил ${res.status}`, { status: 502 });

  const reader = res.body.getReader();
  const first = await reader.read();
  const bytes = first.value ?? new Uint8Array();
  const head = new TextDecoder().decode(bytes.subarray(0, 24));
  const type = res.headers.get("content-type") || "";
  const kind = head.startsWith("#EXT") ? "hls" : bytes[0] === 0x47 ? "ts" : /mp4|webm/.test(type) ? "file" : "bin";

  if (incoming.searchParams.get("probe") === "1") {
    await reader.cancel().catch(() => undefined);
    return Response.json({ kind });
  }

  if (kind === "hls") {
    const rest = await readRest(reader);
    const text = new TextDecoder().decode(concat(bytes, rest));
    const body = rewritePlaylist(text, res.url, incoming.origin);
    return new Response(body, {
      headers: {
        "content-type": "application/vnd.apple.mpegurl; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      if (bytes.byteLength) controller.enqueue(bytes);
      try {
        while (true) {
          const next = await reader.read();
          if (next.done) break;
          if (next.value) controller.enqueue(next.value);
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
    cancel() {
      return reader.cancel();
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": type || (kind === "ts" ? "video/mp2t" : "application/octet-stream"),
      "cache-control": "no-store",
    },
  });
}

function rewritePlaylist(text: string, base: string, origin: string) {
  return text
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith("#")) {
        return line.replace(/URI="([^"]+)"/g, (_all, uri: string) => {
          const abs = publicResolve(uri, base);
          return abs ? `URI="${origin}/api/media?url=${encodeURIComponent(abs)}"` : `URI="${uri}"`;
        });
      }
      const abs = publicResolve(trimmed, base);
      return abs ? `${origin}/api/media?url=${encodeURIComponent(abs)}` : line;
    })
    .join("\n");
}

function publicResolve(ref: string, base: string) {
  try {
    return assertPublicUrl(new URL(ref, base).toString()).toString();
  } catch {
    return null;
  }
}

async function readRest(reader: ReadableStreamDefaultReader<Uint8Array>) {
  const parts: Uint8Array[] = [];
  while (true) {
    const next = await reader.read();
    if (next.done) break;
    if (next.value) parts.push(next.value);
  }
  return concat(...parts);
}

function concat(...parts: Uint8Array[]) {
  const size = parts.reduce((sum, part) => sum + part.byteLength, 0);
  const out = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.byteLength;
  }
  return out;
}
