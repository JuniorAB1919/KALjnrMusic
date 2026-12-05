import { useQuery } from "@tanstack/react-query";
import { getCurrentUser } from "@/lib/auth-api";

export function useAuth() {
  return useQuery({
    queryKey: ["auth", "me"],
    queryFn: getCurrentUser,
    retry: false,
    staleTime: 30_000,
  });
}
