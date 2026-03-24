import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Cycles through a character's state timeline.
 * Returns { currentState, currentIndex, override, setOverride }
 * override: temporary state that replaces the cycle (for easter eggs)
 */
export function useStatusCycle(timeline) {
  const [index, setIndex] = useState(0);
  const [override, setOverride] = useState(null);
  const timerRef = useRef(null);
  const overrideTimerRef = useRef(null);

  const currentEntry = timeline[index % timeline.length];

  useEffect(() => {
    if (override) return; // pause cycling during override

    timerRef.current = setTimeout(() => {
      setIndex((i) => (i + 1) % timeline.length);
    }, currentEntry.duration);

    return () => clearTimeout(timerRef.current);
  }, [index, override, timeline, currentEntry.duration]);

  // Cleanup override timer on unmount
  useEffect(() => {
    return () => {
      if (overrideTimerRef.current) {
        clearTimeout(overrideTimerRef.current);
      }
    };
  }, []);

  // Clear override after a duration
  const setTemporaryOverride = useCallback((state, duration = 4000) => {
    // Clear any existing override timer
    if (overrideTimerRef.current) {
      clearTimeout(overrideTimerRef.current);
    }
    setOverride(state);
    overrideTimerRef.current = setTimeout(() => {
      setOverride(null);
      overrideTimerRef.current = null;
    }, duration);
  }, []);

  return {
    currentState: override || currentEntry.state,
    currentIndex: index,
    override,
    setTemporaryOverride,
  };
}
