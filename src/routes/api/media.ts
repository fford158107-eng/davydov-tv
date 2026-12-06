import { createFileRoute } from "@tanstack/react-router";
import { proxyMedia } from "@/lib/tv/media-proxy";

export const Route = createFileRoute("/api/media")({
  server: {
    handlers: {
      GET: async ({ request }) => proxyMedia(request),
    },
  },
});
