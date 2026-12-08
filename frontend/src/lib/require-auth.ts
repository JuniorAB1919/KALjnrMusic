import { redirect } from "@tanstack/react-router";
import { getCurrentUser } from "@/lib/auth-api";
import { destinationAfterAuth } from "@/lib/auth-navigation";

export async function requireAuth(returnTo?: unknown) {
  const user = await getCurrentUser();
  if (!user) throw redirect({ to: "/login", search: { returnTo: destinationAfterAuth(returnTo) } });
  return user;
}
