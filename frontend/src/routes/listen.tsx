import { createFileRoute } from "@tanstack/react-router";
import { ListenerLayout } from "@/components/music/listener-shell";
export const Route = createFileRoute("/listen")({ component: ListenerLayout });
