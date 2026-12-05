import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/music/auth";
import { pageHead, previewSearch } from "@/lib/music-ui";
export const Route = createFileRoute("/forgot-password")({
  validateSearch: previewSearch,
  head: () => pageHead("Password recovery preview", "Account recovery is not connected yet."),
  component: Page,
});
function Page() {
  const search = Route.useSearch();
  return (
    <AuthPage
      key={`${search.state ?? "default"}-${search.email ?? ""}`}
      mode="forgot"
      search={search}
    />
  );
}
