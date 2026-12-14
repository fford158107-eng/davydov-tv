import { CITIES, TICKER, padNum, type Scene } from "@/lib/tv/data";
import { Stream } from "./Stream";

type Props = {
  scene: Scene;
  kicker: string;
  title: string;
  num: number;
  name: string;
  now: number | null;
  live: boolean;
  watching: boolean;
  streamUrl?: string;
  native?: boolean;
  volume: number;
  muted: boolean;
  audible: boolean;
};

export function Broadcast({ scene, kicker, title, num, name, now, live, watching, streamUrl, native, volume, muted, audible }: Props) {
  return (
    <div className={native ? "absolute inset-0 overflow-hidden bg-transparent" : "absolute inset-0 overflow-hidden bg-bg text-paper"}>
      {native ? null : streamUrl ? (
        <Stream url={streamUrl} volume={volume} muted={muted} audible={audible} />
      ) : (
        <SceneView scene={scene} title={title} kicker={kicker} num={num} now={now} />
      )}
      {!native && <div className="grain absolute inset-0" />}
      <div className="on-video absolute top-5 right-5 text-right md:top-8 md:right-10">
        <div className="text-xs tracking-widest text-stone uppercase">
          {live ? "Прямой эфир" : kicker || "Запись"}
        </div>
        <div className="mt-1 text-sm">
          <span className="tabular-nums text-stone">{padNum(num)}</span>
          <span className="mx-2 text-line">/</span>
          {name}
        </div>
      </div>
      {watching && scene === "news" && <Ticker />}
    </div>
  );
}

function SceneView({
  scene,
  title,
  kicker,
  num,
  now,
}: {
  scene: Scene;
  title: string;
  kicker: string;
  num: number;
  now: number | null;
}) {
  if (scene === "sport") return <Sport title={title} num={num} now={now} />;
  if (scene === "cinema" || scene === "file") return <Cinema title={title} kicker={kicker} file={scene === "file"} />;
  if (scene === "kids") return <Kids title={title} />;
  if (scene === "music") return <Music title={title} />;
  if (scene === "doc") return <Doc title={title} />;
  if (scene === "nature") return <Nature title={title} />;
  if (scene === "region") return <Region title={title} now={now} />;
  if (scene === "night") return <Night title={title} />;
  if (scene === "talk") return <Talk title={title} />;
  return <News title={title} />;
}

function News({ title }: { title: string }) {
  return (
    <div className="absolute inset-0 flex items-end justify-end p-8 pb-24 md:p-16 md:pb-28">
      <div className="max-w-xl text-right">
        <div className="text-xs tracking-[0.32em] text-accent uppercase">Студия</div>
        <h2 className="mt-3 font-serif text-5xl leading-none font-medium text-balance md:text-7xl">{title}</h2>
      </div>
      <div className="absolute top-0 bottom-0 left-[18%] w-px bg-paper/10" />
    </div>
  );
}

function Ticker() {
  const line = [...TICKER, ...TICKER].join("    ·    ");
  return (
    <div className="absolute inset-x-0 bottom-0 border-t border-paper/15 bg-bg/80 py-2">
      <div className="ticker-track text-xs tracking-wide text-paper/80">{line}&nbsp;&nbsp;&nbsp;{line}</div>
    </div>
  );
}

function Sport({ title, num, now }: { title: string; num: number; now: number | null }) {
  const minute = now ? Math.floor(now / 60000) : 12;
  const pairs = [
    ["Север", "Юг"],
    ["Волна", "Гранит"],
    ["Алушта", "Керчь"],
    ["Динамо", "Спарта"],
  ] as const;
  const teams = pairs[num % pairs.length];
  const left = minute % 4;
  const right = Math.floor(minute / 5) % 3;
  const match = minute % 90;
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
      <div className="text-xs tracking-[0.32em] text-accent uppercase">{title}</div>
      <div className="mt-6 flex items-end gap-6 md:gap-10">
        <Team name={teams[0]} />
        <div className="font-serif text-7xl leading-none tabular-nums md:text-9xl">
          {left}
          <span className="mx-3 text-stone">:</span>
          {right}
        </div>
        <Team name={teams[1]} />
      </div>
      <div className="mt-6 text-sm tracking-[0.24em] text-stone uppercase tabular-nums">{match}′  ·  первый тайм</div>
      <div className="absolute inset-x-[12%] top-1/2 h-px bg-paper/10" />
    </div>
  );
}

function Team({ name }: { name: string }) {
  return <div className="w-24 pb-3 text-center text-sm tracking-widest text-stone uppercase md:w-36">{name}</div>;
}

function Cinema({ title, kicker, file }: { title: string; kicker: string; file: boolean }) {
  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="h-10 bg-bg md:h-16" />
      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <div className="text-xs tracking-[0.32em] text-stone uppercase">{file ? kicker || "Локальный файл" : "Художественный фильм"}</div>
        <h2 className="mt-4 max-w-3xl font-serif text-5xl leading-none font-medium text-balance italic md:text-7xl">{title}</h2>
      </div>
      <div className="h-10 bg-bg md:h-16" />
    </div>
  );
}

function Kids({ title }: { title: string }) {
  return (
    <div className="absolute inset-0">
      <div className="drift absolute top-[18%] left-[12%] size-40 rounded-full border border-accent/50 md:size-56" />
      <div className="absolute right-[18%] bottom-[22%] size-24 border border-paper/30 md:size-36" />
      <div className="absolute inset-0 flex items-center justify-end p-8 md:p-20">
        <div className="max-w-md text-right">
          <div className="text-xs tracking-[0.28em] text-accent uppercase">Детский эфир</div>
          <h2 className="mt-3 font-serif text-5xl leading-none md:text-7xl">{title}</h2>
        </div>
      </div>
    </div>
  );
}

function Music({ title }: { title: string }) {
  const bars = [40, 70, 45, 90, 60, 30, 80, 55, 95, 35, 75, 50, 88, 42, 66, 38, 92, 48, 72, 58, 84, 33, 77, 46];
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
      <div className="flex h-36 items-end gap-1 md:h-48">
        {bars.map((h, i) => (
          <span
            key={i}
            className="eq-bar w-1.5 bg-accent md:w-2"
            style={{ height: `${h}%`, animationDelay: `${(i % 8) * 0.12}s`, animationDuration: `${0.8 + (i % 5) * 0.15}s` }}
          />
        ))}
      </div>
      <div className="mt-8 text-center">
        <div className="text-xs tracking-[0.28em] text-stone uppercase">Сейчас звучит</div>
        <h2 className="mt-2 font-serif text-4xl md:text-6xl">{title}</h2>
      </div>
    </div>
  );
}

function Doc({ title }: { title: string }) {
  return (
    <div className="doc-grid absolute inset-0">
      <div className="absolute bottom-16 left-8 max-w-lg md:bottom-24 md:left-16">
        <div className="text-xs tracking-[0.28em] text-accent uppercase">Документальный цикл</div>
        <h2 className="mt-3 font-serif text-5xl leading-none md:text-7xl">{title}</h2>
        <div className="mt-4 text-xs tracking-widest text-stone tabular-nums">44°56′ N · 34°06′ E</div>
      </div>
    </div>
  );
}

function Nature({ title }: { title: string }) {
  return (
    <div className="absolute inset-0">
      <div className="drift absolute top-[22%] right-[18%] size-28 rounded-full border border-paper/40 md:size-40" />
      <div className="absolute inset-x-0 top-[62%] h-px bg-paper/30" />
      <div className="absolute inset-x-0 top-[68%] h-px bg-paper/10" />
      <div className="absolute bottom-16 left-8 md:bottom-24 md:left-16">
        <div className="text-xs tracking-[0.28em] text-stone uppercase">Наблюдение</div>
        <h2 className="mt-3 font-serif text-5xl leading-none md:text-7xl">{title}</h2>
      </div>
    </div>
  );
}

function Region({ title, now }: { title: string; now: number | null }) {
  const minute = now ? Math.floor(now / 60000) : 0;
  const city = CITIES[minute % CITIES.length];
  const temp = 9 + (minute % 11);
  return (
    <div className="absolute inset-0 flex items-center justify-end overflow-hidden p-8 md:p-16">
      <div className="pointer-events-none absolute -right-6 bottom-0 font-serif text-[7rem] leading-none text-paper/5 md:text-[12rem]">
        КРЫМ
      </div>
      <div className="relative max-w-md text-right">
        <div className="text-xs tracking-[0.28em] text-accent uppercase">Регион</div>
        <h2 className="mt-3 font-serif text-5xl leading-none md:text-7xl">{title}</h2>
        <div className="mt-4 text-sm text-stone">
          {city} · {temp}° · ветер {2 + (minute % 5)} м/с
        </div>
      </div>
    </div>
  );
}

function Night({ title }: { title: string }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
      <div className="font-serif text-8xl leading-none md:text-9xl">18+</div>
      <h2 className="mt-4 font-serif text-3xl italic md:text-5xl">{title}</h2>
      <div className="mt-3 text-xs tracking-[0.28em] text-stone uppercase">Ночной эфир</div>
    </div>
  );
}

function Talk({ title }: { title: string }) {
  return (
    <div className="absolute inset-0 flex items-center justify-end p-8 md:p-16">
      <div className="w-full max-w-xl">
        <div className="text-xs tracking-[0.28em] text-accent uppercase">В студии</div>
        <h2 className="mt-3 font-serif text-5xl leading-none md:text-7xl">{title}</h2>
        <div className="mt-8 grid grid-cols-2 gap-6 border-t border-paper/15 pt-4 text-sm">
          <div>
            <div className="text-xs tracking-widest text-stone uppercase">Ведущий</div>
            <div className="mt-1">Илья Мороз</div>
          </div>
          <div>
            <div className="text-xs tracking-widest text-stone uppercase">Гость</div>
            <div className="mt-1">Марина Лесная</div>
          </div>
        </div>
      </div>
    </div>
  );
}
