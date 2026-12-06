import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import mpegts from "mpegts.js";

type Kind = "hls" | "ts" | "file" | "bin";

export function Stream({
  url,
  volume,
  muted,
  audible,
}: {
  url: string;
  volume: number;
  muted: boolean;
  audible: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    let dead = false;
    let hls: { destroy: () => void } | null = null;
    let player: mpegts.Player | null = null;
    setError(null);

    const fail = (message: string) => {
      if (!dead) setError(message);
    };

    const playUrl = `/api/media?url=${encodeURIComponent(url)}`;

    const run = async () => {
      const kind = await probe(playUrl);
      if (dead) return;
      if (kind === "hls" || (kind === "bin" && looksHls(url))) {
        hls = await attachHls(video, playUrl);
      } else if (kind === "file") {
        video.src = playUrl;
      } else if (mpegts.isSupported()) {
        player = attachTs(video, playUrl);
      } else {
        video.src = playUrl;
      }
      if (dead) return;
      await video.play().catch(() => undefined);
    };

    run().catch((error: unknown) => {
      const message = error instanceof Error ? error.message : "Поток не открылся";
      fail(message);
    });

    const onError = () => {
      if (!hls && !player) fail("Поток не открылся");
    };
    video.addEventListener("error", onError);

    return () => {
      dead = true;
      video.removeEventListener("error", onError);
      hls?.destroy();
      player?.destroy();
      video.removeAttribute("src");
      video.load();
    };
  }, [url]);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.muted = muted || !audible;
    video.volume = Math.max(0, Math.min(1, volume / 100));
  }, [volume, muted, audible]);

  return (
    <div className="absolute inset-0 bg-black">
      <video ref={ref} className="h-full w-full bg-black object-contain" autoPlay playsInline />
      {error && (
        <div className="absolute inset-x-0 bottom-0 p-6 md:p-10">
          <p className="max-w-xl font-serif text-3xl leading-none text-paper md:text-5xl">{error}</p>
        </div>
      )}
    </div>
  );
}

async function probe(playUrl: string): Promise<Kind> {
  try {
    const res = await fetch(`${playUrl}&probe=1`);
    if (!res.ok) return "bin";
    const data = (await res.json()) as { kind?: Kind };
    return data.kind ?? "bin";
  } catch {
    return "bin";
  }
}

function looksHls(url: string) {
  return /\.m3u8?(\?|$)/i.test(url);
}

function attachHls(video: HTMLVideoElement, playUrl: string) {
  return new Promise<{ destroy: () => void }>((resolve, reject) => {
    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = playUrl;
      resolve({ destroy() {} });
      return;
    }
    if (!Hls.isSupported()) {
      reject(new Error("Браузер не играет этот поток"));
      return;
    }
    const hls = new Hls({ enableWorker: false, lowLatencyMode: true });
    const timer = window.setTimeout(() => {
      hls.destroy();
      reject(new Error("Поток не открылся"));
    }, 12000);
    hls.on(Hls.Events.ERROR, (_event, data) => {
      if (!data.fatal) return;
      window.clearTimeout(timer);
      hls.destroy();
      reject(new Error("Поток не открылся"));
    });
    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      window.clearTimeout(timer);
      resolve(hls);
    });
    hls.attachMedia(video);
    hls.loadSource(playUrl);
  });
}

function attachTs(video: HTMLVideoElement, playUrl: string) {
  const player = mpegts.createPlayer(
    { type: "mse", isLive: true, url: playUrl },
    { enableWorker: false, enableStashBuffer: false, isLive: true, liveBufferLatencyChasing: true },
  );
  player.attachMediaElement(video);
  player.load();
  return player;
}
