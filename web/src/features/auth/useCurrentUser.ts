import { useQuery } from "@tanstack/react-query";
import { fetchCurrentUser } from "@/features/auth/api";
import { useIsAuthenticated } from "@/features/auth/useIsAuthenticated";

export function useCurrentUser() {
  const isAuthenticated = useIsAuthenticated();

  return useQuery({
    queryKey: ["auth", "me"],
    queryFn: fetchCurrentUser,
    enabled: isAuthenticated,
  });
}
