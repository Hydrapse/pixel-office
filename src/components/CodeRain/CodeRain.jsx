import React, { useState, useEffect, useRef, useMemo } from 'react';
import { generateScreenLines, generateTerminalLines } from './codeLines';
import './CodeRain.css';

const PX = 4;

/**
 * CodeRain — dynamic screen content for Devon's dual monitors.
 * Props:
 *   state: Devon's current state (coding | debugging | thinking | idle | ...)
 *   screen: 'primary' | 'secondary'
 */
export function CodeRain({ state, screen }) {
  // Normalize state to one of the 4 display modes
  const mode = getDisplayMode(state);
  const prevModeRef = useRef(mode);
  const [transitioning, setTransitioning] = useState(false);

  useEffect(() => {
    if (prevModeRef.current !== mode) {
      setTransitioning(true);
      const timer = setTimeout(() => setTransitioning(false), 200);
      prevModeRef.current = mode;
      return () => clearTimeout(timer);
    }
  }, [mode]);

  const renderContent = (m) => {
    if (m === 'idle') {
      return screen === 'primary'
        ? <ScreensaverBounce />
        : <DimScreen />;
    }
    if (m === 'thinking') {
      return <CursorOnly />;
    }
    return (
      <div className="code-rain-container">
        <ScrollingLines mode={m} screen={screen} />
      </div>
    );
  };

  return (
    <div className={`code-rain-wrapper${transitioning ? ' code-rain-enter' : ''}`}>
      {renderContent(mode)}
    </div>
  );
}

function getDisplayMode(state) {
  switch (state) {
    case 'coding':
      return 'coding';
    case 'debugging':
      return 'debugging';
    case 'thinking':
      return 'thinking';
    case 'idle':
    case 'need coffee':
    case 'rubber ducking':
    case 'please stop poking me':
      return 'idle';
    default:
      return 'coding'; // fallback: show code
  }
}

/**
 * Scrolling code/terminal lines that loop infinitely.
 * Lines are generated once and duplicated for seamless loop.
 */
function ScrollingLines({ mode, screen }) {
  const lines = useMemo(() => {
    if (screen === 'secondary') {
      // In debugging mode, secondary screen also shows red/yellow lines
      if (mode === 'debugging') {
        return generateScreenLines('debugging', 8);
      }
      return generateTerminalLines(8);
    }
    return generateScreenLines(mode, 8);
  }, [mode, screen]);

  // Duplicate for seamless loop
  const allLines = useMemo(() => [...lines, ...lines], [lines]);

  const trackClass = `code-rain-track ${mode}`;

  return (
    <div className="code-rain-container">
      <div className={trackClass}>
        {allLines.map((line, i) => (
          <div
            key={i}
            className="code-line"
            style={{
              width: line.width,
              marginLeft: line.indent,
              background: line.color,
            }}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Thinking mode: blank screen + blinking cursor
 */
function CursorOnly() {
  return (
    <div className="code-rain-container" style={{ background: 'var(--screen-bg)' }}>
      <div className="cursor-blink" />
    </div>
  );
}

/**
 * Idle secondary screen: dimmed
 */
function DimScreen() {
  return (
    <div className="code-rain-container code-rain-dim" style={{ background: 'var(--screen-bg)' }} />
  );
}

/**
 * Idle primary screen: 4px bouncing block screensaver.
 * Moves at 4px per step, 8fps, bounces off edges.
 */
function ScreensaverBounce() {
  const [pos, setPos] = useState({ x: 8, y: 8 });
  const velRef = useRef({ dx: PX, dy: PX });
  const rafRef = useRef(null);
  const lastTimeRef = useRef(0);

  // Screen area: 48×32 approx usable (after border)
  const maxX = 40; // 48 - 4(block) - some padding
  const maxY = 24; // 32 - 4(block) - some padding

  useEffect(() => {
    const step = (time) => {
      if (time - lastTimeRef.current >= 125) { // ~8fps
        lastTimeRef.current = time;
        setPos(prev => {
          let { x, y } = prev;
          let { dx, dy } = velRef.current;

          x += dx;
          y += dy;

          if (x <= 0 || x >= maxX) {
            dx = -dx;
            x = Math.max(0, Math.min(x, maxX));
          }
          if (y <= 0 || y >= maxY) {
            dy = -dy;
            y = Math.max(0, Math.min(y, maxY));
          }

          velRef.current = { dx, dy };
          return { x, y };
        });
      }
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div className="code-rain-container" style={{ background: 'var(--screen-bg)' }}>
      <div
        className="screensaver-block"
        style={{
          left: pos.x,
          top: pos.y,
        }}
      />
    </div>
  );
}
