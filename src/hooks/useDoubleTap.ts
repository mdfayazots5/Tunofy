import { useCallback, useEffect, useRef } from 'react';

/** Two taps within this many milliseconds count as a double tap. */
export const DOUBLE_TAP_MS = 300;

/**
 * One press handler for a single and a double tap. The single tap waits DOUBLE_TAP_MS to be
 * sure no second tap follows, so use it only where that short wait is fine.
 */
export function useDoubleTap(onSingle: () => void, onDouble: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef({ onSingle, onDouble });
  latest.current = { onSingle, onDouble };

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
      latest.current.onDouble();
      return;
    }
    timer.current = setTimeout(() => {
      timer.current = null;
      latest.current.onSingle();
    }, DOUBLE_TAP_MS);
  }, []);
}
