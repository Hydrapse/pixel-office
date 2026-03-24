import React from 'react';
import './Furniture.css';

const PX = 4;

export function Plant({ size = 'large', x, y }) {
  const isLarge = size === 'large';
  const w = isLarge ? 16 : 8;
  const h = isLarge ? 24 : 12;

  return (
    <div
      style={{
        position: 'absolute',
        left: x * PX,
        top: y * PX,
        width: w * PX,
        height: h * PX,
        zIndex: 8,
      }}
    >
      {/* Pot */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: (isLarge ? 10 : 6) * PX,
          height: (isLarge ? 8 : 5) * PX,
          background: '#B5651D',
          borderTop: `${PX}px solid #8B4513`,
        }}
      />
      {/* Leaves */}
      <div className="plant-sway" style={{ position: 'absolute', bottom: (isLarge ? 6 : 3) * PX, left: '50%', transform: 'translateX(-50%)' }}>
        {/* Center leaf — pixel staircase top via clip-path */}
        <div
          style={{
            width: (isLarge ? 6 : 4) * PX,
            height: (isLarge ? 14 : 7) * PX,
            background: '#27AE60',
            clipPath: `polygon(${PX}px 0%, calc(100% - ${PX}px) 0%, 100% ${PX}px, 100% 100%, 0% 100%, 0% ${PX}px)`,
            margin: '0 auto',
          }}
        />
        {/* Side leaves — pixel blocks, no borderRadius */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: -(isLarge ? 4 : 2) * PX,
            width: (isLarge ? 6 : 3) * PX,
            height: (isLarge ? 10 : 5) * PX,
            background: '#2ECC71',
            clipPath: `polygon(${PX}px 0%, calc(100% - ${PX}px) 0%, 100% ${PX}px, 100% 100%, 0% 100%, 0% ${PX}px)`,
            transform: 'rotate(-15deg)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            right: -(isLarge ? 4 : 2) * PX,
            width: (isLarge ? 6 : 3) * PX,
            height: (isLarge ? 10 : 5) * PX,
            background: '#2ECC71',
            clipPath: `polygon(${PX}px 0%, calc(100% - ${PX}px) 0%, 100% ${PX}px, 100% 100%, 0% 100%, 0% ${PX}px)`,
            transform: 'rotate(15deg)',
          }}
        />
      </div>
    </div>
  );
}
