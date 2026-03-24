import { useState, useCallback, useRef } from 'react';
import { ACHIEVEMENTS } from '../data/achievements';

const STORAGE_KEY = 'pixelOffice_achievements';

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { progress: {}, unlocked: [] };
    return JSON.parse(raw);
  } catch { return { progress: {}, unlocked: [] }; }
}

export function useAchievements() {
  const [saved, setSaved] = useState(loadSaved);
  const [lastUnlocked, setLastUnlocked] = useState(null);
  const toastQueue = useRef([]);

  const track = useCallback((trackKey, amount = 1) => {
    setSaved(prev => {
      const progress = { ...prev.progress };
      progress[trackKey] = (progress[trackKey] || 0) + amount;
      
      const unlocked = [...prev.unlocked];
      const newlyUnlocked = [];
      
      for (const ach of ACHIEVEMENTS) {
        if (ach.trackKey === trackKey && !unlocked.includes(ach.id) && progress[trackKey] >= ach.target) {
          unlocked.push(ach.id);
          newlyUnlocked.push(ach);
        }
      }
      
      const next = { progress, unlocked };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      
      if (newlyUnlocked.length > 0) {
        setLastUnlocked(newlyUnlocked[0]);
      }
      
      return next;
    });
  }, []);

  const isUnlocked = useCallback((id) => saved.unlocked.includes(id), [saved.unlocked]);
  const getProgress = useCallback((trackKey) => saved.progress[trackKey] || 0, [saved.progress]);
  const dismissToast = useCallback(() => setLastUnlocked(null), []);

  const achievementsWithState = ACHIEVEMENTS.map(a => ({
    ...a,
    unlocked: saved.unlocked.includes(a.id),
    current: saved.progress[a.trackKey] || 0,
  }));

  return {
    track,
    isUnlocked,
    getProgress,
    unlockedCount: saved.unlocked.length,
    totalCount: ACHIEVEMENTS.length,
    achievements: achievementsWithState,
    lastUnlocked,
    dismissToast,
  };
}
