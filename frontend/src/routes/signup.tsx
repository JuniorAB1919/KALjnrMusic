import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/music/auth";
import { pageHead, previewSearch } from "@/lib/music-ui";
export const Route = createFileRoute("/signup")({
  validateSearch: previewSearch,
  head: () =>
    pageHead(
      "Sign-up preview",
      "Account creation is not live yet. KALjnr MUSIC is in development.",
    ),
  component: Page,
});
function Page() {
  const search = Route.useSearch();
  return (
    <AuthPage
      key={`${search.state ?? "default"}-${search.email ?? ""}`}
      mode="signup"
      search={search}
    />
  );
}
