import React from 'react';
import { CodeRain } from '../CodeRain/CodeRain';
import '../Furniture/Furniture.css';

const PX = 4;

/**
 * Renders a desk + chair + monitor setup for each character.
 * Each character has unique desk items.
 */
export function Desk({ characterId, color, state }) {
  return (
    <div style={{ position: 'absolute', top: 0, left: 0, width: 52 * PX, height: 30 * PX }}>
      {/* Desk surface */}
      <div
        style={{
          position: 'absolute',
          top: 10 * PX,
          left: 0,
          width: 48 * PX,
          height: 6 * PX,
          background: 'var(--desk-top)',
          border: `${PX}px solid var(--desk-leg)`,
          zIndex: 15,
        }}
      />
      {/* Desk legs */}
      <div style={{ position: 'absolute', top: 16 * PX, left: 2 * PX, width: 2 * PX, height: 10 * PX, background: 'var(--desk-leg)' }} />
      <div style={{ position: 'absolute', top: 16 * PX, left: 44 * PX, width: 2 * PX, height: 10 * PX, background: 'var(--desk-leg)' }} />

      {/* Chair */}
      <div
        style={{
          position: 'absolute',
          top: 16 * PX,
          left: 20 * PX,
          width: 14 * PX,
          height: 10 * PX,
          zIndex: 12,
        }}
      >
        {/* Seat */}
        <div style={{ width: '100%', height: 4 * PX, background: 'var(--chair)' }} />
        {/* Back */}
        <div style={{
          position: 'absolute',
          top: -6 * PX,
          left: PX,
          width: 12 * PX,
          height: 6 * PX,
          background: color,
          opacity: 0.7,
        }} />
      </div>

      {/* Monitor(s) */}
      <Monitors characterId={characterId} state={state} />

      {/* Character-specific desk items */}
      <UniqueItems characterId={characterId} />
    </div>
  );
}

function Monitors({ characterId, state }) {
  const isDual = characterId === 'devon';

  return (
    <>
      {/* Primary monitor */}
      <div
        style={{
          position: 'absolute',
          top: 2 * PX,
          left: characterId === 'devon' ? 2 * PX : 6 * PX,
          width: 14 * PX,
          height: 10 * PX,
          background: '#333',
          border: `${PX}px solid #222`,
          zIndex: 16,
        }}
      >
        <div
          className="screen-flicker"
          style={{
            width: '100%',
            height: '100%',
            background: 'var(--screen-bg)',
            overflow: 'hidden',
          }}
        >
          {/* Screen content lines */}
          {characterId === 'devon' ? (
            <CodeRain state={state} screen="primary" />
          ) : characterId === 'quinn' ? (
            // Test results: red and green blocks
            <>
              <div style={{ margin: PX, width: 4 * PX, height: PX, background: '#2ECC71' }} />
              <div style={{ marginLeft: PX, width: 4 * PX, height: PX, background: '#2ECC71' }} />
              <div style={{ marginLeft: PX, marginTop: PX, width: 4 * PX, height: PX, background: '#E74C3C' }} />
              <div style={{ marginLeft: PX, width: 4 * PX, height: PX, background: '#2ECC71' }} />
            </>
          ) : (
            // Generic screen
            <>
              <div style={{ margin: PX, width: 6 * PX, height: PX, background: '#999', opacity: 0.5 }} />
              <div style={{ marginLeft: PX, width: 8 * PX, height: PX, background: '#777', opacity: 0.4 }} />
            </>
          )}
        </div>
        {/* Monitor stand */}
        <div style={{ position: 'absolute', bottom: -3 * PX, left: '50%', transform: 'translateX(-50%)', width: 4 * PX, height: 3 * PX, background: '#333' }} />
      </div>

      {/* Second monitor for Devon */}
      {isDual && (
        <div
          style={{
            position: 'absolute',
            top: 2 * PX,
            left: 18 * PX,
            width: 14 * PX,
            height: 10 * PX,
            background: '#333',
            border: `${PX}px solid #222`,
            zIndex: 16,
          }}
        >
          <div
            className="screen-flicker"
            style={{
              width: '100%',
              height: '100%',
              background: 'var(--screen-bg)',
              animationDelay: '0.4s',
            }}
          >
            <CodeRain state={state} screen="secondary" />
          </div>
          <div style={{ position: 'absolute', bottom: -3 * PX, left: '50%', transform: 'translateX(-50%)', width: 4 * PX, height: 3 * PX, background: '#333' }} />
        </div>
      )}
    </>
  );
}

function UniqueItems({ characterId }) {
  switch (characterId) {
    case 'orion':
      return (
        <>
          {/* Coffee cup */}
          <div style={{ position: 'absolute', top: 6 * PX, left: 38 * PX, width: 4 * PX, height: 5 * PX, background: '#FFF', border: `${PX}px solid #DDD`, zIndex: 17 }}>
            <div style={{ width: 2 * PX, height: PX, background: '#8B4513', margin: 'auto', marginTop: PX }} />
          </div>
          {/* Small globe — pixel diamond shape, no borderRadius */}
          <div style={{ position: 'absolute', top: 4 * PX, right: 2 * PX, width: 6 * PX, height: 6 * PX, background: '#3498DB', clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)', border: `${PX}px solid #2471A3`, zIndex: 17 }} />
        </>
      );
    case 'parker':
      return (
        <>
          {/* Sticky notes */}
          <div style={{ position: 'absolute', top: 5 * PX, left: 34 * PX, width: 4 * PX, height: 4 * PX, background: '#FFE066', zIndex: 17 }} />
          <div style={{ position: 'absolute', top: 6 * PX, left: 38 * PX, width: 4 * PX, height: 4 * PX, background: '#FF6B6B', zIndex: 17 }} />
          {/* Tea cup */}
          <div style={{ position: 'absolute', top: 6 * PX, left: 42 * PX, width: 4 * PX, height: 4 * PX, background: '#F5F5DC', border: `${PX}px solid #DDD`, zIndex: 17 }} />
        </>
      );
    case 'devon':
      return (
        <>
          {/* Energy drink */}
          <div style={{ position: 'absolute', top: 4 * PX, left: 36 * PX, width: 3 * PX, height: 6 * PX, background: '#E74C3C', border: `${PX}px solid #C0392B`, zIndex: 17 }} />
          {/* Rubber duck - EASTER EGG TARGET */}
          <div
            className="rubber-duck"
            data-easter="duck"
            style={{
              position: 'absolute',
              top: 5 * PX,
              left: 42 * PX,
              width: 4 * PX,
              height: 4 * PX,
              background: '#F1C40F',
              /* Pixel block top — no borderRadius */
              zIndex: 17,
              cursor: 'pointer',
            }}
          >
            {/* Beak */}
            <div style={{ position: 'absolute', right: -PX, top: PX, width: 2 * PX, height: PX, background: '#E67E22' }} />
            {/* Eye */}
            <div style={{ position: 'absolute', left: PX, top: PX, width: PX, height: PX, background: '#333' }} />
          </div>
        </>
      );
    case 'quinn':
      return (
        <>
          {/* Magnifying glass */}
          <div style={{ position: 'absolute', top: 4 * PX, left: 36 * PX, zIndex: 17 }}>
            <div style={{ width: 6 * PX, height: 6 * PX, clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)', border: `${PX}px solid #8B4513`, background: 'rgba(135,206,235,0.3)' }} />
            <div style={{ position: 'absolute', bottom: -3 * PX, right: -PX, width: 2 * PX, height: 4 * PX, background: '#8B4513', transform: 'rotate(45deg)' }} />
          </div>
          {/* Bug flag */}
          <div
            className="bug-flag"
            data-easter="flag"
            style={{
              position: 'absolute',
              top: 2 * PX,
              left: 44 * PX,
              zIndex: 17,
              cursor: 'pointer',
            }}
          >
            <div style={{ width: PX, height: 8 * PX, background: '#666' }} />
            <div style={{ position: 'absolute', top: 0, left: PX, width: 6 * PX, height: 4 * PX, background: '#E67E22' }}>
              <span style={{ fontSize: '4px', fontFamily: "'Press Start 2P'", color: '#FFF', padding: '1px' }}>BUG</span>
            </div>
          </div>
        </>
      );
    default:
      return null;
  }
}
