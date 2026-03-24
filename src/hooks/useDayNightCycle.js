import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'pixelOffice_lighting';

const PHASES = ['dawn', 'day', 'afternoon', 'sunset', 'evening', 'night'];

const PHASE_CONFIG = {
  dawn:      { overlay: 'rgba(255,200,100,0.07)', windowSky: '#FFD4A0', label: '🌅 晨光' },
  day:       { overlay: 'transparent',            windowSky: '#87CEEB', label: '☀️ 日间' },
  afternoon: { overlay: 'rgba(255,180,60,0.04)',   windowSky: '#7EC8E3', label: '🌤️ 午后' },
  sunset:    { overlay: 'rgba(255,100,30,0.12)',   windowSky: '#FF8C42', label: '🌇 黄昏' },
  evening:   { overlay: 'rgba(20,20,80,0.22)',     windowSky: '#2C3E6B', label: '🌙 夜幕' },
  night:     { overlay: 'rgba(10,10,50,0.30)',     windowSky: '#1A1A3E', label: '🌑 深夜' },
};

function calcPhase(date) {
  const h = date.getHours();
  if (h >= 5  && h < 9)  return 'dawn';
  if (h >= 9  && h < 14) return 'day';
  if (h >= 14 && h < 17) return 'afternoon';
  if (h >= 17 && h < 20) return 'sunset';
  if (h >= 20)           return 'evening';
  return 'night';
}

export function useDayNightCycle() {
  const [autoPhase, setAutoPhase] = useState(() => calcPhase(new Date()));
  const [manualOverride, setManualOverrideRaw] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved && PHASES.includes(saved) ? saved : null;
    } catch {
      return null;
    }
  });

  // Auto-update phase every minute
  useEffect(() => {
    if (manualOverride) return;
    const id = setInterval(() => {
      setAutoPhase(calcPhase(new Date()));
    }, 60_000);
    return () => clearInterval(id);
  }, [manualOverride]);

  // Write CSS variable for window sky color
  const phase = manualOverride || autoPhase;
  useEffect(() => {
    const config = PHASE_CONFIG[phase];
    if (config) {
      document.documentElement.style.setProperty('--window-sky', config.windowSky);
    }
  }, [phase]);

  const setManualOverride = useCallback((value) => {
    if (value === null) {
      localStorage.removeItem(STORAGE_KEY);
      setManualOverrideRaw(null);
      setAutoPhase(calcPhase(new Date()));
    } else if (PHASES.includes(value)) {
      localStorage.setItem(STORAGE_KEY, value);
      setManualOverrideRaw(value);
    }
  }, []);

  return {
    phase,
    phaseConfig: PHASE_CONFIG[phase],
    isAuto: !manualOverride,
    setManualOverride,
    PHASES,
    PHASE_CONFIG,
  };
}
