import { useSyncExternalStore } from "react";
import { readSessionToken, subscribeToSession } from "@/features/auth/session";

export function useIsAuthenticated(): boolean {
  return useSyncExternalStore(subscribeToSession, () => readSessionToken() !== null);
}
