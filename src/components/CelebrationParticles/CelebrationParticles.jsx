import React, { useState, useEffect } from 'react';
import './CelebrationParticles.css';

const STARS = [
  { dx: -20, dy: -24, delay: 0 },
  { dx: 4,   dy: -28, delay: 0.1 },
  { dx: 20,  dy: -20, delay: 0.2 },
];

/**
 * 3 gold star particles that burst outward from the character head.
 * Auto-removes after 0.8s animation.
 */
export function CelebrationParticles({ active = false, onComplete }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (active) {
      setShow(true);
      const timer = setTimeout(() => {
        setShow(false);
        onComplete?.();
      }, 900); // slightly longer than animation to ensure completion
      return () => clearTimeout(timer);
    }
  }, [active, onComplete]);

  if (!show) return null;

  return (
    <div className="celebration-particles">
      {STARS.map((star, i) => (
        <span
          key={i}
          className="celebration-star"
          style={{
            '--dx': `${star.dx}px`,
            '--dy': `${star.dy}px`,
            animationDelay: `${star.delay}s`,
          }}
        >
          ⭐
        </span>
      ))}
    </div>
  );
}
