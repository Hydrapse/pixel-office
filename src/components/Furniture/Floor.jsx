import React from 'react';

const PX = 4;
const COLS = 20;
const ROWS = 20;

export function Floor() {
  const tiles = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const isLight = (r + c) % 2 === 0;
      tiles.push(
        <div
          key={`${r}-${c}`}
          style={{
            position: 'absolute',
            left: c * 8 * PX,
            top: 40 * PX + r * 5 * PX,
            width: 8 * PX,
            height: 5 * PX,
            background: isLight ? 'var(--floor-light)' : 'var(--floor-dark)',
          }}
        />
      );
    }
  }
  return (
    <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}>
      {tiles}
    </div>
  );
}
