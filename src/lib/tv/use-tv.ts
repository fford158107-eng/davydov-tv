import { useEffect, useState } from "react";
import {
  APPS,
  channelById,
  epgWindow,
  profileLabel,
  visibleChannels,
  visibleRubrics,
  type AccentId,
} from "./data";
import {
  applyPersisted,
  bumpVolume,
  confirm,
  focusChannel,
  focusRubric,
  goHomeIndex,
  initialState,
  loadPersisted,
  move,
  normalize,
  persistSlice,
  setPlayer,
  pinBackspace,
  pressDigit,
  retreat,
  seek,
  setAccent,
  setQuery,
  tick,
  toggleFavorite,
  toggleMenu,
  toggleMute,
  togglePause,
  activateEpg,
  type Dir,
  type State,
} from "./engine";
import {
  adoptPlaylist,
  DEFAULT_PLAYLIST,
  fetchPlaylistText,
  loadPlaylistPrefs,
  parseM3u,
  savePlaylistPrefs,
  type PlaylistPrefs,
} from "./playlist";
import { openSystemPlayer, syncNativePlayback } from "./external-player";
import { loadEpg } from "./epg";

function filteredSafeItems(state: State) {
  const app = APPS[state.appIndex] ?? APPS[0];
  const q = state.appQuery.trim().toLowerCase();
  return app.items.filter((item) => !q || item.title.toLowerCase().includes(q) || item.note.toLowerCase().includes(q));
}

export function useTv() {
  const [state, setState] = useState<State>(initialState);
  const [now, setNow] = useState<number | null>(null);
  const [epgNote, setEpgNote] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [playlist, setPlaylist] = useState({
    url: DEFAULT_PLAYLIST,
    draft: DEFAULT_PLAYLIST,
    saved: [DEFAULT_PLAYLIST] as string[],
    status: "loading" as "loading" | "ready" | "error",
    message: "Загрузка плейлиста…",
  });

  useEffect(() => {
    const saved = loadPersisted();
    if (saved) setState((s) => applyPersisted(s, saved));
    setHydrated(true);
    let prev = Date.now();
    setNow(prev);
    const id = window.setInterval(() => {
      const t = Date.now();
      const dt = Math.min(2, (t - prev) / 1000);
      prev = t;
      setNow(t);
      setState((s) => tick(s, t, dt));
    }, 500);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const prefs = loadPlaylistPrefs();
    setPlaylist((current) => ({
      ...current,
      url: prefs.url,
      draft: prefs.url,
      saved: prefs.saved,
    }));
    if (prefs.source === "file" && prefs.fileText) {
      applyText(prefs.fileText, prefs.fileName || "Файл", prefs);
      return;
    }
    void applyUrl(prefs.url, prefs);
    // load once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated || state.player !== "system" || !state.watching || state.playback) return;
    const url = channelById(state.channelId).url;
    if (!url) return;
    const opened = openSystemPlayer(url);
    setState((current) => ({
      ...current,
      watching: false,
      osd: {
        kind: "hint",
        text: opened ? "Системный плеер" : "Нет приложения для этого потока",
        until: Date.now() + 2600,
      },
    }));
  }, [hydrated, state.player, state.watching, state.playback, state.channelId]);

  useEffect(() => {
    if (!hydrated) return;
    syncNativePlayback(state.player, channelById(state.channelId).url, channelById(state.channelId).name);
  }, [hydrated, state.player, state.channelId]);

  useEffect(() => {
    if (!hydrated) return;
    persistSlice(state);
  }, [
    hydrated,
    state.accent,
    state.volume,
    state.muted,
    state.profile,
    state.pin,
    state.favorites,
    state.player,
    state.channelId,
    state.rubricId,
  ]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = Boolean(target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA"));
      const key = e.key;
      if (typing) {
        if (key === "Escape") target?.blur();
        return;
      }
      const nowTs = Date.now();
      const run = (fn: (s: State) => State) => {
        e.preventDefault();
        setState(fn);
      };
      if (key === "Backspace" && state.pinMode) return run(pinBackspace);
      if (/^[0-9]$/.test(key)) return run((s) => pressDigit(s, key, nowTs));
      if (key === "ArrowUp") return run((s) => move(s, "up", nowTs));
      if (key === "ArrowDown") return run((s) => move(s, "down", nowTs));
      if (key === "ArrowLeft") return run((s) => move(s, "left", nowTs));
      if (key === "ArrowRight") return run((s) => move(s, "right", nowTs));
      if (key === "Enter") return run((s) => confirm(s, nowTs));
      if (key === "Escape" || key === "Backspace") return run((s) => retreat(s, nowTs));
      if (key === "m" || key === "M") return run((s) => toggleMenu(s));
      if (key === " " ) return run((s) => (s.playback ? togglePause(s) : confirm(s, nowTs)));
      if (key === "f" || key === "F") return run((s) => toggleFavorite(s, nowTs));
      if (key === "+" || key === "=") return run((s) => bumpVolume(s, 5, nowTs));
      if (key === "-" || key === "_") return run((s) => bumpVolume(s, -5, nowTs));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state.pinMode]);

  useEffect(() => {
    document.querySelectorAll<HTMLElement>("[data-active='true']").forEach((el) => {
      el.scrollIntoView({ block: "nearest" });
    });
  }, [
    state.channelId,
    state.epgIndex,
    state.zone,
    state.section,
    state.homeIndex,
    state.mediaSource,
    state.mediaFile,
    state.appIndex,
    state.appItem,
    state.profileIndex,
    state.rubricId,
  ]);

  const channel = channelById(state.channelId);
  const slots = now ? epgWindow(channel, now) : [];
  const current = slots.find((slot) => slot.state === "current") ?? null;
  const list = visibleChannels(state.rubricId, state.profile, state.favorites);
  const rubrics = visibleRubrics(state.profile);
  const app = APPS[state.appIndex] ?? APPS[0];
  const appItems = filteredSafeItems(state);

  const at = (fn: (s: State, nowTs: number) => State) => setState((s) => fn(s, Date.now()));

  return {
    state,
    now,
    channel,
    slots,
    current,
    list,
    rubrics,
    app,
    appItems,
    profileName: profileLabel(state.profile),
    epgNote,
    move: (dir: Dir) => at((s, t) => move(s, dir, t)),
    ok: () => at(confirm),
    back: () => at(retreat),
    menu: () => setState((s) => toggleMenu(s)),
    digit: (d: string) => at((s, t) => pressDigit(s, d, t)),
    volume: (delta: number) => at((s, t) => bumpVolume(s, delta, t)),
    mute: () => at(toggleMute),
    favorite: () => at(toggleFavorite),
    pause: () => setState((s) => togglePause(s)),
    seek: (delta: number) => at((s, t) => seek(s, delta, t)),
    focusChannel: (id: string) => setState((s) => focusChannel(s, id)),
    focusRubric: (id: string) => setState((s) => focusRubric(s, id)),
    armEpg: (index: number) => setState((s) => ({ ...s, zone: "epg", epgIndex: index, section: "tv", playback: null })),
    playEpg: (index: number) =>
      setState((s) => activateEpg(s, index, Date.now(), epgWindow(channelById(s.channelId), Date.now()))),
    openHome: (index: number) => setState((s) => goHomeIndex(s, index)),
    focusHome: (index: number) => setState((s) => ({ ...s, homeIndex: index })),
    setAccent: (accent: AccentId) => setState((s) => setAccent(s, accent)),
    choosePlayer: (player: "builtin" | "ijk" | "system") => setState((s) => setPlayer(s, player, Date.now())),
    setQuery: (query: string) => setState((s) => setQuery(s, query)),
    pinKey: (d: string) => at((s, t) => pressDigit(s, d, t)),
    pinBack: () => setState((s) => pinBackspace(s)),
    focusMediaSource: (index: number) => setState((s) => ({ ...s, zone: "media-source", mediaSource: index, mediaFile: 0 })),
    focusMediaFile: (index: number) => setState((s) => ({ ...s, zone: "media-file", mediaFile: index })),
    focusApp: (index: number) => setState((s) => ({ ...s, zone: "apps", appIndex: index, appItem: 0 })),
    focusAppItem: (index: number) => setState((s) => ({ ...s, zone: "app-item", appItem: index })),
    focusProfile: (index: number) => setState((s) => ({ ...s, profileIndex: index })),
    resume: () => setState((s) => (s.playback ? { ...s, watching: true } : s)),
    playlist,
    setPlaylistDraft: (draft: string) => setPlaylist((current) => ({ ...current, draft })),
    loadPlaylistUrl: (url?: string) => {
      const prefs = loadPlaylistPrefs();
      const next = (url ?? playlist.draft).trim();
      void applyUrl(next, { ...prefs, url: next, source: "url" });
    },
    loadPlaylistFile: async (file: File) => {
      const text = await file.text();
      const prefs = loadPlaylistPrefs();
      applyText(text, file.name, { ...prefs, source: "file", fileName: file.name, fileText: text });
    },
  };

  function takeChannels(channels: ReturnType<typeof parseM3u>, message: string, prefs: PlaylistPrefs) {
    adoptPlaylist(channels);
    savePlaylistPrefs(prefs);
    setState((current) =>
      normalize({
        ...current,
        rubricId: "all",
        channelId: channels.some((channel) => channel.id === current.channelId) ? current.channelId : channels[0].id,
      }),
    );
    setPlaylist((current) => ({
      ...current,
      url: prefs.url,
      draft: prefs.source === "file" ? current.draft : prefs.url,
      saved: prefs.saved,
      status: "ready",
      message,
    }));
  }

  function applyText(text: string, name: string, prefs: PlaylistPrefs) {
    try {
      const channels = parseM3u(text);
      if (!channels.length) throw new Error("В плейлисте нет каналов");
      takeChannels(channels, `${name} · ${channels.length}`, { ...prefs, saved: prefs.saved });
      void refreshGuide(text, prefs.url);
    } catch (error) {
      setPlaylist((current) => ({
        ...current,
        status: "error",
        message: error instanceof Error ? error.message : "Плейлист не открылся",
      }));
    }
  }

  async function applyUrl(url: string, prefs: PlaylistPrefs) {
    const target = url.trim();
    if (!target) return;
    setPlaylist((current) => ({ ...current, status: "loading", message: "Загрузка плейлиста…", url: target, draft: target }));
    try {
      const text = await fetchPlaylistText(target);
      const channels = parseM3u(text);
      if (!channels.length) throw new Error("В плейлисте нет каналов");
      const saved = [target, ...prefs.saved.filter((item) => item !== target)].slice(0, 8);
      takeChannels(channels, `${channels.length} каналов`, { ...prefs, url: target, saved, source: "url", fileText: undefined, fileName: undefined });
      void refreshGuide(text, target);
    } catch (error) {
      setPlaylist((current) => ({
        ...current,
        status: "error",
        message: error instanceof Error ? error.message : "Плейлист не открылся",
      }));
    }
  }

  async function refreshGuide(text: string, playlistUrl: string) {
    setEpgNote("Программа…");
    try {
      const matched = await loadEpg(text, playlistUrl);
      setEpgNote(matched ? `Программа: ${matched}` : "Программа не найдена");
      if (matched) setState((current) => normalize(current));
    } catch {
      setEpgNote("Программа не загрузилась");
    }
  }
}

export type Tv = ReturnType<typeof useTv>;
