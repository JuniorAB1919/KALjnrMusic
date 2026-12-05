import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/music/auth";
import { pageHead, previewSearch } from "@/lib/music-ui";
export const Route = createFileRoute("/verify-email")({
  validateSearch: previewSearch,
  head: () => pageHead("Email-verification preview", "Email delivery is not connected yet."),
  component: Page,
});
function Page() {
  const search = Route.useSearch();
  return (
    <AuthPage
      key={`${search.state ?? "default"}-${search.email ?? ""}`}
      mode="verify"
      search={search}
    />
  );
}
