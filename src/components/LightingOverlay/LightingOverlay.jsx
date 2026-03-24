import React, { useState, useCallback, useEffect, useRef } from 'react';
import './LightingOverlay.css';

const PHASE_EMOJIS = {
  dawn: '🌅',
  day: '☀️',
  afternoon: '🌤️',
  sunset: '🌇',
  evening: '🌙',
  night: '🌑',
};

/**
 * LightingOverlay — full-scene color overlay + manual phase switcher.
 * Props:
 *   phase: current time phase
 *   phaseConfig: { overlay, windowSky, label }
 *   isAuto: whether auto mode is active
 *   setManualOverride: function to set manual phase or null for auto
 *   PHASES: array of phase names
 *   PHASE_CONFIG: full config map
 */
export function LightingOverlay({
  phase,
  phaseConfig,
  isAuto,
  setManualOverride,
  PHASES,
  PHASE_CONFIG,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Close menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [menuOpen]);

  const handleSelect = useCallback((value) => {
    setManualOverride(value);
    setMenuOpen(false);
  }, [setManualOverride]);

  return (
    <>
      {/* Color overlay */}
      <div
        className="lighting-overlay"
        style={{ background: phaseConfig.overlay }}
      />

      {/* Phase toggle button */}
      <div className="time-phase-toggle" ref={menuRef}>
        <button
          className="time-phase-btn"
          onClick={() => setMenuOpen(!menuOpen)}
          title={phaseConfig.label}
        >
          {PHASE_EMOJIS[phase] || '☀️'}
        </button>

        {menuOpen && (
          <div className="time-phase-menu">
            {PHASES.map((p) => (
              <button
                key={p}
                className={`time-phase-option ${phase === p ? 'active' : ''}`}
                onClick={() => handleSelect(p)}
              >
                {PHASE_EMOJIS[p]} {PHASE_CONFIG[p].label}
              </button>
            ))}
            <div className="time-phase-divider" />
            <button
              className={`time-phase-option ${isAuto ? 'active' : ''}`}
              onClick={() => handleSelect(null)}
            >
              🔄 自动
            </button>
          </div>
        )}
      </div>
    </>
  );
}
