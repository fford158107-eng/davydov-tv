import { clsx } from "clsx";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import type { ReactNode } from "react";
import { ACCENTS, APPS, HOME, MEDIA, PROFILES, epgWindow, formatDay, formatDuration, formatHM, padNum, type Slot } from "@/lib/tv/data";
import type { Tv } from "@/lib/tv/use-tv";
import { useTv } from "@/lib/tv/use-tv";
import { Broadcast } from "./Broadcast";

export function Portal() {
  const tv = useTv();
  const { state, channel, current } = tv;
  const playingTitle = state.playback?.title ?? current?.title ?? channel.shows[0]?.title ?? channel.name;
  const live = !state.playback;
  const scene = state.playback?.kind === "file" || state.playback?.kind === "app" ? "file" : channel.scene;

  const streamUrl =
    channel.url && !state.playback && (state.watching || state.section === "tv") ? channel.url : undefined;
  const stackVideo = state.section === "tv" && !state.watching && !state.pinMode;

  return (
    <div
      data-accent={state.accent}
      className={clsx("relative h-dvh overflow-hidden bg-bg text-paper antialiased", stackVideo && "flex flex-col")}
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
          volume={state.volume}
          muted={state.muted}
          audible={state.watching}
        />
      </div>

      {!state.watching && state.section === "home" && <div className="scrim-home pointer-events-none absolute inset-0" />}
      {!state.watching && state.section !== "home" && <div className="scrim pointer-events-none absolute inset-0 hidden md:block" />}

      {state.section === "home" && !state.pinMode && <HomeScreen tv={tv} />}
      {state.section === "tv" && !state.watching && !state.pinMode && <GuideScreen tv={tv} />}
      {state.section === "media" && !state.watching && !state.pinMode && <MediaScreen tv={tv} />}
      {state.section === "apps" && !state.watching && !state.pinMode && <AppsScreen tv={tv} />}
      {state.section === "profile" && !state.pinMode && <ProfileScreen tv={tv} />}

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

function Wordmark({ tv }: { tv: Tv }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <div className="text-sm tracking-widest text-paper uppercase">Davydov TV</div>
        <div className="mt-1 text-xs text-stone">{tv.profileName}</div>
      </div>
      <div className="text-right tabular-nums">
        <div className="text-2xl font-light">{tv.now ? formatHM(tv.now) : "—:—"}</div>
        <div className="text-xs tracking-widest text-stone uppercase">{tv.now ? formatDay(tv.now) : ""}</div>
      </div>
    </div>
  );
}

function HomeScreen({ tv }: { tv: Tv }) {
  return (
    <div className="absolute inset-0 z-10 flex flex-col px-6 py-6 md:px-16 md:py-12">
      <Wordmark tv={tv} />
      <div className="flex flex-1 flex-col justify-center">
        <div className="text-xs tracking-[0.28em] text-stone uppercase">Абонентский портал</div>
        <nav className="mt-6 flex flex-col gap-1" aria-label="Главное меню">
          {HOME.map((item, index) => {
            const active = tv.state.homeIndex === index;
            return (
              <button
                key={item.id}
                type="button"
                data-active={active ? "true" : undefined}
                onClick={() => tv.openHome(index)}
                onFocus={() => tv.focusHome(index)}
                className="group flex items-baseline gap-6 py-1 text-left"
              >
                <span
                  className={clsx(
                    "font-light tracking-tight transition-colors duration-200",
                    "text-5xl md:text-7xl",
                    active ? "text-paper" : "text-stone",
                  )}
                >
                  {item.label}
                </span>
                {active && (
                  <span className="hidden font-serif text-2xl text-accent italic md:inline">{item.desc}</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
      <div className="flex items-end justify-between gap-4">
        <Hints text="↑↓ выбор · OK войти · + − громкость" />
        <a href="/davydov-tv.zip" download="davydov-tv.zip" className="text-xs tracking-widest text-stone uppercase">
          Архив
        </a>
      </div>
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
          <button
            type="button"
            data-active={state.zone === "back" ? "true" : undefined}
            onClick={tv.back}
            className={clsx(
              "text-xs tracking-[0.32em] uppercase",
              state.zone === "back" ? "text-accent" : "text-stone hover:text-paper",
            )}
          >
            Меню
          </button>
          <div className="text-right tabular-nums">
            <div className="text-xl font-light">{tv.now ? formatHM(tv.now) : "—:—"}</div>
            <div className="text-xs text-stone">{tv.profileName}</div>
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
        <Hints text="← рубрики · → программа · OK смотреть · M меню · F избранное · 0–9 номер" />
      </div>
    </section>
  );
}

function MediaScreen({ tv }: { tv: Tv }) {
  const source = MEDIA[tv.state.mediaSource];
  return (
    <ListScreen tv={tv} kicker="Плеер" title="Носители" hint="OK открыть · ← назад · пробел пауза в просмотре">
      <div className="grid min-h-0 flex-1 gap-8 md:grid-cols-2">
        <div>
          {MEDIA.map((item, index) => (
            <button
              key={item.id}
              type="button"
              data-active={tv.state.zone === "media-source" && tv.state.mediaSource === index ? "true" : undefined}
              onClick={() => {
                if (tv.state.zone === "media-source" && tv.state.mediaSource === index) tv.ok();
                else tv.focusMediaSource(index);
              }}
              className={clsx(
                "block w-full border-l-2 py-3 pl-3 text-left text-2xl font-light md:text-4xl",
                tv.state.mediaSource === index ? "border-accent text-paper" : "border-transparent text-stone",
              )}
            >
              {item.name}
            </button>
          ))}
        </div>
        <div className="border-t border-line pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-8">
          <div className="text-xs tracking-[0.28em] text-stone uppercase">{source.name}</div>
          <div className="mt-4">
            {source.files.map((file, index) => {
              const active = tv.state.zone === "media-file" && tv.state.mediaFile === index;
              return (
                <button
                  key={file.title}
                  type="button"
                  data-active={active ? "true" : undefined}
                  onClick={() => {
                    if (active) tv.ok();
                    else tv.focusMediaFile(index);
                  }}
                  className={clsx(
                    "flex w-full items-baseline justify-between gap-4 border-l-2 py-3 pl-3 text-left",
                    active ? "border-accent text-paper" : "border-transparent text-stone",
                  )}
                >
                  <span className="truncate font-serif text-2xl md:text-3xl">{file.title}</span>
                  <span className="shrink-0 text-sm tabular-nums">{file.minutes} мин</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </ListScreen>
  );
}

function AppsScreen({ tv }: { tv: Tv }) {
  return (
    <ListScreen tv={tv} kicker="Приложения" title="Полки" hint="Поиск на полке · OK смотреть · это демонстрация, не вход в сервис">
      <div className="grid min-h-0 flex-1 gap-8 md:grid-cols-2">
        <div>
          {APPS.map((item, index) => (
            <button
              key={item.id}
              type="button"
              data-active={tv.state.zone === "apps" && tv.state.appIndex === index ? "true" : undefined}
              onClick={() => {
                if (tv.state.zone === "apps" && tv.state.appIndex === index) tv.ok();
                else tv.focusApp(index);
              }}
              className={clsx(
                "block w-full border-l-2 py-3 pl-3 text-left",
                tv.state.appIndex === index ? "border-accent text-paper" : "border-transparent text-stone",
              )}
            >
              <span className="text-3xl font-light md:text-5xl">{item.name}</span>
            </button>
          ))}
        </div>
        <div className="border-t border-line pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-8">
          <div className="text-xs tracking-[0.28em] text-stone uppercase">{tv.app.note}</div>
          <input
            value={tv.state.appQuery}
            onChange={(e) => tv.setQuery(e.target.value)}
            placeholder="Поиск по полке"
            className="mt-4 w-full border-b border-line bg-transparent py-2 text-base text-paper outline-none placeholder:text-stone focus:border-accent"
          />
          <div className="mt-4">
            {tv.appItems.length === 0 && <p className="py-6 font-serif text-2xl text-stone italic">Ничего не нашлось</p>}
            {tv.appItems.map((item, index) => {
              const active = tv.state.zone === "app-item" && tv.state.appItem === index;
              return (
                <button
                  key={item.title}
                  type="button"
                  data-active={active ? "true" : undefined}
                  onClick={() => {
                    if (active) tv.ok();
                    else tv.focusAppItem(index);
                  }}
                  className={clsx(
                    "flex w-full flex-col border-l-2 py-3 pl-3 text-left",
                    active ? "border-accent text-paper" : "border-transparent text-stone",
                  )}
                >
                  <span className="font-serif text-2xl md:text-3xl">{item.title}</span>
                  <span className="text-sm">{item.note}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </ListScreen>
  );
}

function ProfileScreen({ tv }: { tv: Tv }) {
  const rows = [
    ...PROFILES.map((p) => ({ key: p.id, label: p.label, note: p.note })),
    { key: "color", label: "Цвет оператора", note: ACCENTS.find((a) => a.id === tv.state.accent)?.label ?? "" },
    { key: "pin", label: "Сбросить PIN", note: tv.state.pin ? "Задан на этом устройстве" : "Ещё не задан" },
  ];
  return (
    <ListScreen tv={tv} kicker="Профиль" title="Кто смотрит" hint="18+ просит PIN · ← → меняет цвет">
      <div className="max-w-xl">
        {rows.map((row, index) => {
          const active = tv.state.profileIndex === index;
          return (
            <button
              key={row.key}
              type="button"
              data-active={active ? "true" : undefined}
              onClick={() => {
                if (active) tv.ok();
                else tv.focusProfile(index);
              }}
              className={clsx(
                "flex w-full items-baseline justify-between gap-4 border-l-2 py-3 pl-3 text-left",
                active ? "border-accent text-paper" : "border-transparent text-stone",
              )}
            >
              <span className="text-2xl font-light md:text-4xl">{row.label}</span>
              <span className="text-sm">{index < 3 && tv.state.profile === PROFILES[index].id ? "сейчас · " : ""}{row.note}</span>
            </button>
          );
        })}
        <div className="mt-8 flex flex-wrap gap-3 pl-3">
          {ACCENTS.map((accent) => (
            <button
              key={accent.id}
              type="button"
              onClick={() => tv.setAccent(accent.id)}
              className={clsx(
                "flex items-center gap-2 border-b py-2",
                tv.state.accent === accent.id ? "border-paper text-paper" : "border-transparent text-stone",
              )}
            >
              <span data-accent={accent.id} className="size-2.5 bg-accent" />
              {accent.label}
            </button>
          ))}
        </div>
      </div>
    </ListScreen>
  );
}

function ListScreen({
  tv,
  kicker,
  title,
  hint,
  children,
}: {
  tv: Tv;
  kicker: string;
  title: string;
  hint: string;
  children: ReactNode;
}) {
  return (
    <section className="absolute inset-0 z-10 flex flex-col bg-bg/88 px-4 pt-4 pb-28 md:bg-transparent md:px-10 md:pt-8 md:pb-16">
      <div className="flex items-start justify-between">
        <button type="button" onClick={tv.back} className="text-xs tracking-[0.32em] text-stone uppercase hover:text-paper">
          Меню
        </button>
        <div className="text-right tabular-nums text-xl font-light">{tv.now ? formatHM(tv.now) : "—:—"}</div>
      </div>
      <div className="mt-6 text-xs tracking-[0.28em] text-accent uppercase">{kicker}</div>
      <h2 className="mt-2 font-serif text-5xl leading-none md:text-6xl">{title}</h2>
      <div className="mt-6 flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
      <Hints text={hint} />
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
