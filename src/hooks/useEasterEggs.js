import { useRef, useCallback } from 'react';

/**
 * Tracks click counts and idle time for easter eggs.
 */
export function useEasterEggs() {
  const clickCounts = useRef({});
  const lastActivity = useRef(Date.now());

  const trackClick = useCallback((targetId) => {
    lastActivity.current = Date.now();
    if (!clickCounts.current[targetId]) {
      clickCounts.current[targetId] = { count: 0, lastTime: 0 };
    }
    const now = Date.now();
    const entry = clickCounts.current[targetId];

    // Reset if more than 2s gap
    if (now - entry.lastTime > 2000) {
      entry.count = 0;
    }
    entry.count++;
    entry.lastTime = now;

    return entry.count;
  }, []);

  const getIdleTime = useCallback(() => {
    return Date.now() - lastActivity.current;
  }, []);

  const resetIdle = useCallback(() => {
    lastActivity.current = Date.now();
  }, []);

  return { trackClick, getIdleTime, resetIdle };
}
