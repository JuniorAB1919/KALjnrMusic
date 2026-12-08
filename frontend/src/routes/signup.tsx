import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/music/auth";
import { pageHead, previewSearch } from "@/lib/music-ui";
import { getCurrentUser } from "@/lib/auth-api";
import { redirect } from "@tanstack/react-router";
import { destinationForAuthenticatedUser } from "@/lib/auth-navigation";
export const Route = createFileRoute("/signup")({
  validateSearch: previewSearch,
  beforeLoad: async ({ search }) => {
    const destination = destinationForAuthenticatedUser(await getCurrentUser(), search.returnTo);
    if (destination) throw redirect({ href: destination });
  },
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
