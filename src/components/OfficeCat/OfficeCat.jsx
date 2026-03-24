import React from 'react';
import { CatSprite } from './CatSprite';
import './OfficeCat.css';

const PX = 4;

export function OfficeCat({ catState, hearts, onCatClick, colors }) {
  const zIndex = 20 + Math.floor(catState.y / PX);

  return (
    <div
      className={`office-cat cat-${catState.behavior} ${catState.isOnDesk ? 'cat-on-desk' : ''}`}
      style={{
        left: catState.x,
        top: catState.y,
        zIndex,
      }}
      onClick={(e) => { e.stopPropagation(); onCatClick(); }}
    >
      <CatSprite
        behavior={catState.behavior}
        colors={colors}
        facing={catState.facing}
      />

      {/* Shadow (not when on desk) */}
      {!catState.isOnDesk && <div className="cat-shadow" />}

      {/* Sleeping ZZZ */}
      {catState.behavior === 'sleeping' && (
        <div className="cat-zzz">Z z z</div>
      )}

      {/* Hearts on purring */}
      {hearts.map(h => (
        <div key={h.id} className="cat-heart">❤️</div>
      ))}
    </div>
  );
}
