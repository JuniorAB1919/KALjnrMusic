import { redirect } from "@tanstack/react-router";
import { getCurrentUser } from "@/lib/auth-api";

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) throw redirect({ to: "/login" });
  return user;
}
