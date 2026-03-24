import React from 'react';
import './Furniture.css';
import { WeatherParticles } from '../Weather/WeatherParticles';

const PX = 4;

// Star positions within window pane (relative to window interior)
const EVENING_STARS = [
  { x: 12, y: 8, delay: '0s' },
  { x: 40, y: 16, delay: '0.7s' },
  { x: 28, y: 6, delay: '1.3s' },
];

const NIGHT_STARS = [
  { x: 12, y: 8, delay: '0s' },
  { x: 40, y: 16, delay: '0.7s' },
  { x: 28, y: 6, delay: '1.3s' },
  { x: 52, y: 10, delay: '0.4s' },
  { x: 20, y: 20, delay: '1.8s' },
];

function WindowPane({ x, phase, weatherType }) {
  const showStars = phase === 'evening' || phase === 'night';
  const stars = phase === 'night' ? NIGHT_STARS : EVENING_STARS;

  return (
    <div
      className="window-pane"
      style={{
        position: 'absolute',
        left: x * PX,
        top: 3 * PX,
        width: 20 * PX,
        height: 28 * PX,
      }}
    >
      {/* Frame */}
      <div
        style={{
          width: '100%',
          height: '100%',
          border: `${PX}px solid #A0896C`,
          background: 'var(--window-sky)',
          position: 'relative',
          transition: 'background 120s linear',
        }}
      >
        {/* Cross bar */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 0,
            width: PX,
            height: '100%',
            background: '#A0896C',
            transform: 'translateX(-50%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: 0,
            width: '100%',
            height: PX,
            background: '#A0896C',
            transform: 'translateY(-50%)',
          }}
        />
        {/* Curtain left */}
        <div className="curtain curtain-left" />
        <div className="curtain curtain-right" />
        {/* Light shimmer animation */}
        <div className="window-light" />

        {/* Stars (evening/night only) */}
        {showStars && stars.map((star, i) => (
          <div
            key={i}
            className="star"
            style={{
              left: star.x,
              top: star.y,
              animationDelay: star.delay,
            }}
          />
        ))}
        {weatherType && <WeatherParticles type={weatherType} />}
      </div>
    </div>
  );
}

export function Windows({ phase, weatherType }) {
  return (
    <>
      <WindowPane x={8} phase={phase} weatherType={weatherType} />
      <WindowPane x={36} phase={phase} weatherType={weatherType} />
      <WindowPane x={96} phase={phase} weatherType={weatherType} />
      <WindowPane x={124} phase={phase} weatherType={weatherType} />
    </>
  );
}
