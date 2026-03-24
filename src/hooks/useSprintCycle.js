import { useState, useEffect, useCallback, useRef } from 'react';
import { SPRINT_PHASES } from '../data/sprintPhases';

export function useSprintCycle() {
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [sprintCount, setSprintCount] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const startRef = useRef(Date.now());

  const currentPhase = SPRINT_PHASES[phaseIndex];
  const progress = Math.min(100, (elapsed / currentPhase.duration) * 100);

  useEffect(() => {
    startRef.current = Date.now();
    const interval = setInterval(() => {
      const now = Date.now();
      const newElapsed = now - startRef.current;
      
      if (newElapsed >= currentPhase.duration) {
        setIsTransitioning(true);
        setTimeout(() => {
          setIsTransitioning(false);
          setElapsed(0);
          startRef.current = Date.now();
          setPhaseIndex(prev => {
            const next = (prev + 1) % SPRINT_PHASES.length;
            if (next === 0) setSprintCount(c => c + 1);
            return next;
          });
        }, 1200);
        clearInterval(interval);
      } else {
        setElapsed(newElapsed);
      }
    }, 500);

    return () => clearInterval(interval);
  }, [phaseIndex, currentPhase.duration]);

  const getCharacterTimeline = useCallback((charId) => {
    return currentPhase.characterOverrides[charId] || [];
  }, [currentPhase]);

  return {
    currentPhase,
    phaseIndex,
    elapsed,
    progress,
    sprintCount,
    isTransitioning,
    getCharacterTimeline,
    phases: SPRINT_PHASES,
  };
}
