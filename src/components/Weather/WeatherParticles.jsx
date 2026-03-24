import React, { useMemo } from 'react';
import './WeatherParticles.css';

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

export function WeatherParticles({ type = 'sunny' }) {
  const particles = useMemo(() => {
    switch (type) {
      case 'sunny':
        return Array.from({ length: 2 }, (_, i) => ({
          kind: 'sun-ray',
          style: {
            left: `${20 + i * 40}%`,
            animationDelay: `${i * 1.5}s`,
          },
        }));
      case 'cloudy':
        return Array.from({ length: 2 }, (_, i) => ({
          kind: 'cloud-shape',
          style: {
            top: `${10 + i * 30}%`,
            animationDelay: `${i * 3}s`,
            animationDuration: `${randomBetween(5, 8)}s`,
          },
        }));
      case 'rainy':
        return Array.from({ length: 6 }, (_, i) => ({
          kind: 'rain-drop',
          style: {
            left: `${10 + i * 15}%`,
            animationDelay: `${randomBetween(0, 0.6)}s`,
            animationDuration: `${randomBetween(0.4, 0.8)}s`,
          },
        }));
      case 'snowy':
        return Array.from({ length: 5 }, (_, i) => ({
          kind: 'snow-flake',
          style: {
            left: `${5 + i * 20}%`,
            animationDelay: `${randomBetween(0, 2)}s`,
            animationDuration: `${randomBetween(1.5, 3)}s`,
          },
        }));
      case 'stormy':
        return [
          ...Array.from({ length: 8 }, (_, i) => ({
            kind: 'rain-drop',
            style: {
              left: `${5 + i * 12}%`,
              animationDelay: `${randomBetween(0, 0.4)}s`,
              animationDuration: `${randomBetween(0.3, 0.6)}s`,
            },
          })),
          {
            kind: 'storm-flash',
            style: {},
          },
        ];
      default:
        return [];
    }
  }, [type]);

  if (particles.length === 0) return null;

  return (
    <div className="weather-particles">
      {particles.map((p, i) => (
        <div key={i} className={p.kind} style={p.style} />
      ))}
    </div>
  );
}
