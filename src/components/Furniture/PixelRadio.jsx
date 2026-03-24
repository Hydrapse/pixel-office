import React, { useState, useRef, useEffect } from 'react';
import './PixelRadio.css';

export function PixelRadio({ isPlaying, volume, isMuted, onToggleMusic, onSetVolume, onToggleMute }) {
  const [showPanel, setShowPanel] = useState(false);
  const clickCountRef = useRef(0);
  const debounceRef = useRef(null);
  const panelRef = useRef(null);

  // Close panel on outside click
  useEffect(() => {
    if (!showPanel) return;
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setShowPanel(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showPanel]);

  const handleClick = (e) => {
    e.stopPropagation();
    if (debounceRef.current) return;
    debounceRef.current = setTimeout(() => { debounceRef.current = null; }, 300);

    if (!isPlaying) {
      // First click: start music
      onToggleMusic();
    } else {
      clickCountRef.current++;
      if (clickCountRef.current % 2 === 1) {
        // Odd click while playing: show volume panel
        setShowPanel(p => !p);
      } else {
        // Even click while playing: stop music
        setShowPanel(false);
        onToggleMusic();
        clickCountRef.current = 0;
      }
    }
  };

  const handleSliderClick = (e) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const pct = Math.max(0, Math.min(1, x / rect.width));
    onSetVolume(pct);
  };

  return (
    <div className={`pixel-radio ${isPlaying ? 'radio-playing' : ''}`} ref={panelRef}>
      <div className="radio-body" onClick={handleClick}>
        {/* Antenna */}
        <div className="radio-antenna">
          <div className="radio-antenna-tip" />
        </div>
        {/* Speaker grille */}
        <div className="radio-speaker" />
        {/* LEDs */}
        <div className="radio-led" style={{ left: 4, background: '#2ECC71' }} />
        <div className="radio-led" style={{ left: 12, background: '#F1C40F' }} />
        <div className="radio-led" style={{ left: 20, background: '#E74C3C' }} />
      </div>

      {/* Volume panel */}
      {showPanel && (
        <div className="radio-volume-panel" onClick={e => e.stopPropagation()}>
          <div className="radio-slider" onClick={handleSliderClick}>
            <div className="radio-slider-fill" style={{ width: `${(isMuted ? 0 : volume) * 100}%` }} />
            <div className="radio-slider-knob" style={{ left: `${(isMuted ? 0 : volume) * 100}%` }} />
          </div>
          <button
            className={`radio-mute-btn ${isMuted ? 'muted' : ''}`}
            onClick={(e) => { e.stopPropagation(); onToggleMute(); }}
          >
            {isMuted ? '🔇' : '🔊'}
          </button>
        </div>
      )}
    </div>
  );
}
