import { useSyncExternalStore } from "react";

const never = () => () => undefined;

/**
 * False until React controls the page. Forms wait for it before they can be sent, because the
 * browser would otherwise send them by itself and lose what was typed.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
}
