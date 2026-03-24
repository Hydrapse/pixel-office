import React, { useState, useEffect, useCallback, useRef } from 'react';
import './Clock.css';

const PX = 4;

/**
 * Pixel-art cuckoo clock — hangs on wall left of bulletin board.
 * Displays local time with hour/minute/second hands.
 * Pendulum swings continuously; cuckoo bird pops out on the hour.
 */
export function Clock({ onCuckoo }) {
  const [time, setTime] = useState(() => new Date());
  const [cuckooActive, setCuckooActive] = useState(false);
  const lastCuckooHour = useRef(-1);

  // Tick every second
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Cuckoo on the hour
  useEffect(() => {
    const h = time.getHours();
    const m = time.getMinutes();
    const s = time.getSeconds();
    if (m === 0 && s === 0 && h !== lastCuckooHour.current) {
      lastCuckooHour.current = h;
      setCuckooActive(true);
      if (onCuckoo) onCuckoo();
      const timer = setTimeout(() => setCuckooActive(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [time, onCuckoo]);

  const seconds = time.getSeconds();
  const minutes = time.getMinutes();
  const hours = time.getHours() % 12;

  // Angles
  const secAngle = seconds * 6;            // 360/60
  const minAngle = minutes * 6;            // 360/60
  const hrAngle = hours * 30 + minutes * 0.5; // 360/12 + smooth

  return (
    <div className="clock" style={{ left: 68 * PX, top: 3 * PX }}>
      {/* Triangular roof */}
      <div className="clock-roof">
        <div className="clock-roof-row clock-roof-r1" />
        <div className="clock-roof-row clock-roof-r2" />
      </div>

      {/* Cuckoo door & bird */}
      <div className={`clock-cuckoo-area ${cuckooActive ? 'cuckoo-active' : ''}`}>
        <div className="clock-cuckoo-door" />
        <div className="clock-cuckoo-bird">
          {/* Bird body */}
          <div className="bird-body" />
          <div className="bird-beak" />
        </div>
      </div>

      {/* Clock body */}
      <div className="clock-body">
        {/* Face */}
        <div className="clock-face">
          {/* Tick marks at 12, 3, 6, 9 */}
          <div className="clock-tick clock-tick-12" />
          <div className="clock-tick clock-tick-3" />
          <div className="clock-tick clock-tick-6" />
          <div className="clock-tick clock-tick-9" />

          {/* Center dot */}
          <div className="clock-center" />

          {/* Hour hand */}
          <div
            className="clock-hand clock-hand-hour"
            style={{ transform: `rotate(${hrAngle}deg)` }}
          />

          {/* Minute hand */}
          <div
            className="clock-hand clock-hand-minute"
            style={{ transform: `rotate(${minAngle}deg)` }}
          />

          {/* Second hand — discrete steps via CSS transition: steps(1) already in CSS */}
          <div
            className="clock-hand clock-hand-second"
            style={{ transform: `rotate(${secAngle}deg)` }}
          />
        </div>
      </div>

      {/* Pendulum */}
      <div className="clock-pendulum-container">
        <div className="clock-pendulum">
          <div className="clock-pendulum-rod" />
          <div className="clock-pendulum-bob" />
        </div>
      </div>
    </div>
  );
}
