import { createFileRoute } from "@tanstack/react-router";
import { ListenerLayout } from "@/components/music/listener-shell";
import { requireAuth } from "@/lib/require-auth";
export const Route = createFileRoute("/listen")({
  beforeLoad: ({ location }) => requireAuth(location.href),
  component: ListenerLayout,
});
