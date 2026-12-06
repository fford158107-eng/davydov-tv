import { createFileRoute } from "@tanstack/react-router";
import { Portal } from "@/components/tv/Portal";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <Portal />;
}
