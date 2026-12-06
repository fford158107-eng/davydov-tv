import { createFileRoute } from "@tanstack/react-router";
import { readPlaylist } from "@/lib/tv/media-proxy";

export const Route = createFileRoute("/api/playlist")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const raw = new URL(request.url).searchParams.get("url");
        if (!raw) return new Response("Нет адреса", { status: 400 });
        try {
          const text = await readPlaylist(raw);
          return new Response(text, {
            headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : "Плейлист не открылся";
          return new Response(message, { status: 502 });
        }
      },
    },
  },
});
