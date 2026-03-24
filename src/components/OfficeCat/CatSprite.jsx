import React from 'react';

const PX = 4;

// Pixel grid definitions for each pose
// 0 = transparent, 1 = primary, 2 = secondary, 3 = belly, 4 = eye (#333), 5 = nose (#FFB6C1)
const SITTING = [
  [0,0,0,0,1,1,0,0,1,1,0,0],
  [0,0,0,1,1,1,1,1,1,1,0,0],
  [0,0,1,4,1,1,1,4,1,1,0,0],
  [0,0,1,1,1,5,1,1,1,1,0,0],
  [0,0,0,1,1,1,1,1,1,0,0,0],
  [0,0,1,1,1,1,1,1,1,1,0,0],
  [0,1,1,1,3,3,3,3,1,1,1,0],
  [0,1,1,1,3,3,3,3,1,1,1,0],
  [0,1,1,1,1,1,1,1,1,1,1,0],
  [0,1,1,0,0,0,0,0,0,1,1,0],
  [0,1,1,0,0,0,0,0,0,1,1,0],
  [0,0,0,0,0,0,0,0,0,0,0,2],
];

const SLEEPING = [
  [0,0,0,0,0,0,0,0],
  [0,1,1,1,1,1,1,0],
  [1,1,4,1,4,1,1,0],
  [1,1,1,5,1,1,0,0],
  [1,3,3,3,3,1,0,0],
  [1,1,1,1,1,1,2,0],
];

const GROOMING = [
  [0,0,0,0,1,1,0,0,1,1,0,0],
  [0,0,0,1,1,1,1,1,1,1,0,0],
  [0,0,1,4,1,1,1,4,1,1,0,0],
  [0,1,1,1,1,5,1,1,1,1,0,0],
  [0,1,0,1,1,1,1,1,1,0,0,0],
  [0,0,1,1,1,1,1,1,1,1,0,0],
  [0,1,1,1,3,3,3,3,1,1,1,0],
  [0,1,1,1,3,3,3,3,1,1,1,0],
  [0,1,1,1,1,1,1,1,1,1,1,0],
  [0,1,1,0,0,0,0,0,0,1,1,0],
  [0,1,1,0,0,0,0,0,0,1,1,0],
  [0,0,0,0,0,0,0,0,0,0,0,2],
];

const COLOR_MAP = {
  1: 'primary',
  2: 'secondary',
  3: 'belly',
  4: '#333333',
  5: '#FFB6C1',
};

function renderGrid(grid, colors) {
  const rows = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const val = grid[r][c];
      if (val === 0) continue;
      const color = typeof COLOR_MAP[val] === 'string' && COLOR_MAP[val].startsWith('#')
        ? COLOR_MAP[val]
        : colors[COLOR_MAP[val]] || colors.primary;
      rows.push(
        <div
          key={`${r}-${c}`}
          style={{
            position: 'absolute',
            left: c * PX,
            top: r * PX,
            width: PX,
            height: PX,
            background: color,
          }}
        />
      );
    }
  }
  return rows;
}

export function CatSprite({ behavior, colors, facing }) {
  let grid = SITTING;
  let w = 12;
  let h = 12;

  if (behavior === 'sleeping') {
    grid = SLEEPING;
    w = 8;
    h = 6;
  } else if (behavior === 'grooming') {
    grid = GROOMING;
  }

  return (
    <div
      className={`cat-sprite cat-${behavior}`}
      style={{
        position: 'relative',
        width: w * PX,
        height: h * PX,
        transform: facing === 'left' ? 'scaleX(-1)' : 'none',
        imageRendering: 'pixelated',
      }}
    >
      {renderGrid(grid, colors)}
    </div>
  );
}
