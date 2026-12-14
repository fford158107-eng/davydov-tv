import { clsx } from "clsx";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { epgWindow, formatDay, formatDuration, formatHM, padNum, type Slot } from "@/lib/tv/data";
import type { Tv } from "@/lib/tv/use-tv";
import { useTv } from "@/lib/tv/use-tv";
import { Broadcast } from "./Broadcast";
import { hasIjkPlayer } from "@/lib/tv/external-player";

export function Portal() {
  const tv = useTv();
  const { state, channel, current } = tv;
  const playingTitle = state.playback?.title ?? current?.title ?? channel.shows[0]?.title ?? channel.name;
  const live = !state.playback;
  const scene = state.playback?.kind === "file" || state.playback?.kind === "app" ? "file" : channel.scene;

  const native = state.player === "ijk" && hasIjkPlayer();
  const streamUrl =
    !native && state.player !== "system" && channel.url && !state.playback && !state.pinMode ? channel.url : undefined;
  const stackVideo = state.section === "tv" && !state.watching && !state.pinMode;

  useEffect(() => {
    const color = native ? "transparent" : "";
    document.body.style.background = color;
    document.documentElement.style.background = color;
  }, [native]);

  return (
    <div
      data-accent={state.accent}
      className={clsx("relative h-dvh overflow-hidden text-paper antialiased", !native && "bg-bg", stackVideo && "flex flex-col")}
    >
      <div className={clsx(stackVideo ? "relative aspect-video w-full shrink-0 md:absolute md:inset-0 md:aspect-auto" : "absolute inset-0")}>
        <Broadcast
          scene={scene}
          kicker={state.playback?.kicker ?? ""}
          title={playingTitle}
          num={channel.num}
          name={channel.name}
          now={tv.now}
          live={live}
          watching={state.watching}
          streamUrl={streamUrl}
          native={native}
          volume={state.volume}
          muted={state.muted}
          audible
        />
      </div>

      {!state.watching && <div className="scrim pointer-events-none absolute inset-0 hidden md:block" />}

      {!state.watching && !state.pinMode && <GuideScreen tv={tv} />}

      {state.watching && <WatchChrome tv={tv} title={playingTitle} />}
      {state.osd?.kind === "hint" && !state.pinMode && (
        <div className="pointer-events-none absolute bottom-28 left-1/2 z-30 max-w-[90vw] -translate-x-1/2 text-center text-sm tracking-wide text-paper md:bottom-16">
          {state.osd.text}
        </div>
      )}
      {state.volumeUntil > (tv.now ?? 0) && <VolumeMeter tv={tv} />}
      {state.pinMode && <PinScreen tv={tv} />}
      {!state.watching && <Remote tv={tv} />}
      {state.watching && !state.playback && <WatchRemote tv={tv} />}
    </div>
  );
}

function PlaylistBar({ tv }: { tv: Tv }) {
  return (
    <form
      className="mt-4"
      onSubmit={(event) => {
        event.preventDefault();
        tv.loadPlaylistUrl();
      }}
    >
      <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <label className="min-w-[12rem] flex-1">
          <span className="text-xs tracking-[0.28em] text-stone uppercase">Плейлист</span>
          <input
            value={tv.playlist.draft}
            onChange={(event) => tv.setPlaylistDraft(event.target.value)}
            spellCheck={false}
            inputMode="url"
            className="mt-1 w-full border-b border-line bg-transparent py-1 text-sm text-paper outline-none"
          />
        </label>
        <button type="submit" className="pb-1 text-xs tracking-widest text-paper uppercase">
          Загрузить
        </button>
        <label className="cursor-pointer pb-1 text-xs tracking-widest text-stone uppercase">
          Файл
          <input
            type="file"
            accept=".m3u,.m3u8,audio/x-mpegurl,application/vnd.apple.mpegurl"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void tv.loadPlaylistFile(file);
              event.target.value = "";
            }}
          />
        </label>
      </div>
      <p className={clsx("mt-2 text-xs", tv.playlist.status === "error" ? "text-accent" : "text-stone")}>
        {tv.playlist.message}
      </p>
      {tv.playlist.saved.length > 0 && (
        <div className="mt-2 flex gap-4 overflow-x-auto">
          {tv.playlist.saved.map((url) => (
            <button
              key={url}
              type="button"
              onClick={() => tv.loadPlaylistUrl(url)}
              className={clsx("shrink-0 text-xs", url === tv.playlist.url ? "text-paper" : "text-stone")}
            >
              {playlistLabel(url)}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}

function playlistLabel(url: string) {
  try {
    const parsed = new URL(url);
    const file = parsed.pathname.split("/").filter(Boolean).pop();
    return file || parsed.host;
  } catch {
    return url;
  }
}

function GuideScreen({ tv }: { tv: Tv }) {
  const { state, list, rubrics, slots, current } = tv;
  const focusSlot = slots[state.epgIndex] ?? current;
  const headline = state.zone === "epg" && focusSlot ? focusSlot : current;
  return (
    <section className="relative z-10 flex min-h-0 flex-1 flex-col bg-bg md:absolute md:inset-0 md:bg-transparent">
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-4 pb-28 md:overflow-hidden md:px-10 md:pt-8 md:pb-16">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {(
              [
                ["builtin", "Встроенный"],
                ["ijk", "IJK"],
                ["system", "Системный"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                data-active={state.zone === "player" && state.player === id ? "true" : undefined}
                onClick={() => tv.choosePlayer(id)}
                className={clsx(
                  "border-b py-1 text-xs tracking-[0.18em] uppercase",
                  state.player === id ? "border-accent text-paper" : "border-transparent text-stone",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="text-right tabular-nums">
            <div className="text-xl font-light">{tv.now ? formatHM(tv.now) : "—:—"}</div>
            <div className="text-xs text-stone">
              {state.player === "ijk" ? "IJK" : state.player === "system" ? "Системный" : "Встроенный"}
              {tv.epgNote ? ` · ${tv.epgNote}` : ""}
            </div>
          </div>
        </div>

        <PlaylistBar tv={tv} />

        <div className="mt-4 flex gap-4 overflow-x-auto pb-2 md:mt-6 md:gap-6">
          {rubrics.map((rubric) => {
            const active = state.rubricId === rubric.id;
            return (
              <button
                key={rubric.id}
                type="button"
                data-active={active && state.zone === "rubric" ? "true" : undefined}
                onClick={() => tv.focusRubric(rubric.id)}
                className={clsx(
                  "shrink-0 border-b py-2 text-sm tracking-wide",
                  active ? "border-accent text-paper" : "border-transparent text-stone",
                )}
              >
                {rubric.label}
              </button>
            );
          })}
        </div>

        <div className="mt-2 grid gap-6 md:mt-4 md:min-h-0 md:flex-1 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] md:gap-12 md:overflow-hidden">
          <div className="md:min-h-0 md:overflow-y-auto md:pr-1">
            {list.length === 0 && (
              <p className="py-8 font-serif text-3xl text-stone italic">В избранном пока пусто. Клавиша F на канале.</p>
            )}
            {list.map((item) => {
              const selected = item.id === state.channelId;
              const active = selected && state.zone === "channel";
              const fav = state.favorites.includes(item.id);
              const onNow = tv.now ? epgWindow(item, tv.now).find((slot) => slot.state === "current")?.title : item.shows[0]?.title;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-active={active ? "true" : undefined}
                  onClick={() => {
                    if (active) tv.ok();
                    else tv.focusChannel(item.id);
                  }}
                  className={clsx(
                    "grid w-full grid-cols-[3.2rem_minmax(0,1fr)] items-baseline gap-3 border-l-2 py-2.5 pl-3 text-left md:grid-cols-[3.2rem_minmax(0,0.7fr)_minmax(0,1fr)]",
                    active ? "border-accent" : "border-transparent",
                  )}
                >
                  <span className={clsx("tabular-nums", selected ? "text-accent" : "text-stone")}>{padNum(item.num)}</span>
                  <span className={clsx("truncate text-lg", selected ? "text-paper" : "text-stone")}>
                    {fav ? "· " : ""}
                    {item.name}
                  </span>
                  <span className="col-start-2 truncate text-sm text-stone md:col-start-auto">{selected && current ? current.title : onNow}</span>
                </button>
              );
            })}
          </div>

          <div className="border-t border-line pt-4 md:min-h-0 md:overflow-y-auto md:border-t-0 md:border-l md:pt-0 md:pl-8">
            {headline ? (
              <>
                <div className="text-xs tracking-[0.28em] text-accent uppercase">
                  {headline.state === "past" ? "Архив" : headline.state === "future" ? "Далее" : "Сейчас"}
                </div>
                <h2 className="mt-2 font-serif text-4xl leading-none text-balance md:text-6xl">{headline.title}</h2>
                <div className="mt-3 text-sm text-stone tabular-nums">
                  {tv.now ? `${formatHM(headline.start)} — ${formatHM(headline.end)}` : "—:—"}
                  {headline.archived ? "  ·  ► запись" : ""}
                </div>
                {headline.state === "current" && tv.now && (
                  <div className="mt-4 h-px w-full max-w-md bg-line">
                    <div
                      className="h-px bg-accent"
                      style={{ width: `${Math.round(progress(headline, tv.now) * 100)}%` }}
                    />
                  </div>
                )}
              </>
            ) : (
              <p className="font-serif text-3xl text-stone italic">Считаем программу…</p>
            )}
            <div className="mt-6">
              {slots.map((slot, index) => {
                const active = state.zone === "epg" && state.epgIndex === index;
                return (
                  <button
                    key={`${slot.start}-${slot.title}`}
                    type="button"
                    data-active={active ? "true" : undefined}
                    onClick={() => {
                      if (active) tv.playEpg(index);
                      else tv.armEpg(index);
                    }}
                    className={clsx(
                      "flex w-full items-baseline gap-4 border-l-2 py-2 pl-3 text-left",
                      active ? "border-accent text-paper" : "border-transparent text-stone",
                    )}
                  >
                    <span className="w-12 shrink-0 tabular-nums">{tv.now ? formatHM(slot.start) : "—:—"}</span>
                    <span className="truncate">{slot.archived ? "►  " : ""}{slot.title}</span>
                  </button>
                );
              })}
            </div>
            {state.playback && (
              <button type="button" onClick={tv.resume} className="mt-4 text-sm tracking-wide text-accent">
                Продолжить · {state.playback.title}
              </button>
            )}
          </div>
        </div>
        <Hints text="↑ плеер · ← → выбор · OK смотреть · M экран · F избранное · 0–9 номер" />
      </div>
    </section>
  );
}

function WatchChrome({ tv, title }: { tv: Tv; title: string }) {
  const { state, channel, current } = tv;
  const showTune = Boolean(state.digits) || state.osd?.kind === "tune";
  return (
    <>
      {showTune && (
        <div className="on-video pointer-events-none absolute bottom-36 left-5 z-20 md:bottom-28 md:left-14">
          <div className="text-7xl leading-none font-light tabular-nums md:text-9xl">
            {state.digits || padNum(channel.num)}
          </div>
          {!state.digits && (
            <>
              <div className="mt-2 text-2xl md:text-4xl">{channel.name}</div>
              <div className="font-serif text-xl italic md:text-3xl">{title}</div>
              {current && tv.now && !state.playback && (
                <div className="mt-3 h-px w-48 bg-paper/20">
                  <div className="h-px bg-accent" style={{ width: `${Math.round(progress(current, tv.now) * 100)}%` }} />
                </div>
              )}
            </>
          )}
        </div>
      )}
      {state.playback && (
        <div className="fade-bottom absolute inset-x-0 bottom-0 z-20 px-5 pt-16 pb-28 md:px-14 md:pb-10">
          <div className="text-xs tracking-[0.28em] text-accent uppercase">{state.playback.kicker}</div>
          <div className="mt-1 font-serif text-3xl md:text-4xl">{state.playback.title}</div>
          <button
            type="button"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = (e.clientX - rect.left) / rect.width;
              const next = ratio * state.playback!.duration;
              tv.seek(next - state.playback!.position);
            }}
            className="mt-4 block h-6 w-full max-w-3xl cursor-pointer"
            aria-label="Перемотка"
          >
            <span className="block h-px w-full bg-paper/25">
              <span
                className="block h-px bg-accent"
                style={{ width: `${(state.playback.position / state.playback.duration) * 100}%` }}
              />
            </span>
          </button>
          <div className="mt-3 flex items-center gap-5 text-sm tracking-wide">
            <span className="tabular-nums text-stone">
              {formatDuration(state.playback.position)} / {formatDuration(state.playback.duration)}
            </span>
            <button type="button" onClick={() => tv.seek(-30)} className="text-paper">−30</button>
            <button type="button" onClick={tv.pause} className="text-paper">{state.playback.paused ? "▶" : "❚❚"}</button>
            <button type="button" onClick={() => tv.seek(30)} className="text-paper">+30</button>
            <button type="button" onClick={tv.back} className="text-paper">■</button>
            <button type="button" onClick={tv.menu} className="text-paper md:hidden">Меню</button>
            <span className="hidden text-stone md:inline">{state.playback.paused ? "пауза" : "идёт"} · пробел пауза · OK меню</span>
          </div>
        </div>
      )}
    </>
  );
}

function VolumeMeter({ tv }: { tv: Tv }) {
  const level = tv.state.muted ? 0 : tv.state.volume;
  return (
    <div className="absolute top-1/2 right-4 z-30 -translate-y-1/2 text-center md:right-8">
      <div className="text-xs tracking-widest text-stone uppercase">{level === 0 ? "Выкл" : "Звук"}</div>
      <div className="relative mx-auto mt-3 h-36 w-px bg-line">
        <div className="absolute bottom-0 w-px bg-accent" style={{ height: `${level}%` }} />
      </div>
      <div className="mt-3 text-sm tabular-nums">{level}</div>
    </div>
  );
}

function PinScreen({ tv }: { tv: Tv }) {
  const title =
    tv.state.pinMode === "confirm" ? "Повторите PIN" : tv.state.pinMode === "unlock" ? "Введите PIN" : "Задайте PIN";
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];
  return (
    <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-bg px-6">
      <div className="text-xs tracking-[0.32em] text-accent uppercase">Профиль 18+</div>
      <h2 className="mt-3 font-serif text-5xl">{title}</h2>
      <div className="mt-8 flex gap-4">
        {Array.from({ length: 4 }, (_, i) => (
          <span key={i} className={clsx("size-3 border border-paper", i < tv.state.pinEntry.length && "bg-paper")} />
        ))}
      </div>
      <div className="mt-8 grid w-full max-w-xs grid-cols-3 gap-2">
        {keys.map((key, index) =>
          key ? (
            <button
              key={index}
              type="button"
              onClick={() => (key === "⌫" ? tv.pinBack() : tv.pinKey(key))}
              className="h-14 border border-line text-xl text-paper hover:border-accent"
            >
              {key}
            </button>
          ) : (
            <span key={index} />
          ),
        )}
      </div>
      <button type="button" onClick={tv.back} className="mt-6 text-sm tracking-widest text-stone uppercase">
        Отмена
      </button>
    </div>
  );
}

function Remote({ tv }: { tv: Tv }) {
  return (
    <div className="absolute inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 px-3 pt-10 pb-4 fade-bottom md:hidden">
      <button type="button" onClick={tv.back} className="h-12 px-3 text-xs tracking-widest text-stone uppercase">
        Назад
      </button>
      <div className="grid grid-cols-3 gap-1">
        <span />
        <Pad onClick={() => tv.move("up")} label="Вверх"><ChevronUp className="size-5" /></Pad>
        <span />
        <Pad onClick={() => tv.move("left")} label="Влево"><ChevronLeft className="size-5" /></Pad>
        <button type="button" onClick={tv.ok} className="size-12 border border-paper text-xs tracking-widest text-paper">
          OK
        </button>
        <Pad onClick={() => tv.move("right")} label="Вправо"><ChevronRight className="size-5" /></Pad>
        <span />
        <Pad onClick={() => tv.move("down")} label="Вниз"><ChevronDown className="size-5" /></Pad>
        <span />
      </div>
      <button type="button" onClick={tv.favorite} className="h-12 px-3 text-xs tracking-widest text-stone uppercase">
        Избр
      </button>
    </div>
  );
}

function WatchRemote({ tv }: { tv: Tv }) {
  return (
    <div className="absolute inset-x-0 bottom-0 z-30 flex items-center justify-between px-3 pt-6 pb-4 md:hidden">
      <button type="button" onClick={() => tv.volume(-5)} className="h-12 px-3 text-paper">−</button>
      <button type="button" onClick={tv.menu} className="h-12 border border-paper/40 px-4 text-xs tracking-widest text-paper uppercase">
        Меню
      </button>
      <div className="flex gap-2">
        <Pad onClick={() => tv.move("up")} label="Канал вверх"><ChevronUp className="size-5" /></Pad>
        <Pad onClick={() => tv.move("down")} label="Канал вниз"><ChevronDown className="size-5" /></Pad>
      </div>
      <button type="button" onClick={() => tv.volume(5)} className="h-12 px-3 text-paper">+</button>
    </div>
  );
}

function Pad({ children, onClick, label }: { children: ReactNode; onClick: () => void; label: string }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="flex size-12 items-center justify-center text-paper">
      {children}
    </button>
  );
}

function Hints({ text }: { text: string }) {
  return <p className="pointer-events-none mt-4 hidden text-xs tracking-wide text-stone md:block">{text}</p>;
}

function progress(slot: Slot, now: number) {
  const span = slot.end - slot.start;
  if (span <= 0) return 0;
  return Math.min(1, Math.max(0, (now - slot.start) / span));
}
