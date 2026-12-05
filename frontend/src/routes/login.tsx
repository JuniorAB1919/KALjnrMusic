import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/music/auth";
import { pageHead, previewSearch } from "@/lib/music-ui";
export const Route = createFileRoute("/login")({
  validateSearch: previewSearch,
  head: () => pageHead("Log-in preview", "Accounts are not live yet. This is a design preview."),
  component: Page,
});
function Page() {
  const search = Route.useSearch();
  return (
    <AuthPage
      key={`${search.state ?? "default"}-${search.email ?? ""}`}
      mode="login"
      search={search}
    />
  );
}
