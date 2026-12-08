import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/music/auth";
import { pageHead, previewSearch } from "@/lib/music-ui";
import { getCurrentUser } from "@/lib/auth-api";
import { redirect } from "@tanstack/react-router";
import { destinationForAuthenticatedUser } from "@/lib/auth-navigation";
export const Route = createFileRoute("/login")({
  validateSearch: previewSearch,
  beforeLoad: async ({ search }) => {
    const destination = destinationForAuthenticatedUser(await getCurrentUser(), search.returnTo);
    if (destination) throw redirect({ href: destination });
  },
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
