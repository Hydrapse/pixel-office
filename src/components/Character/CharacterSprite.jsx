import React from 'react';

const PX = 4;

/**
 * Renders a pixel character using pure CSS divs.
 * Each character has unique features based on their ID.
 * The sprite sits within a 24x24 pixel grid (96x96 CSS px).
 */
export function CharacterSprite({ characterId, color, colorDark, state, isWalking }) {
  const isTyping = state === 'coding' || state === 'debugging' || state === 'testing' || state === 'planning';
  const isThinking = state === 'thinking';
  const isIdle = state === 'idle';
  const isFoundBug = state === 'found-bug';

  const bodyClass = isWalking
    ? 'walking-sprite'
    : isTyping
    ? 'typing'
    : isThinking
    ? 'thinking-anim'
    : isFoundBug
    ? 'found-bug-anim'
    : 'breathing';

  return (
    <div
      className={bodyClass}
      style={{
        position: 'relative',
        width: 24 * PX,
        height: 24 * PX,
      }}
    >
      {/* Shadow on ground */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 4 * PX,
          width: 16 * PX,
          height: 2 * PX,
          background: 'rgba(0,0,0,0.15)',
          /* Pixel-style ellipse shadow using clip-path instead of borderRadius */
          clipPath: 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)',
        }}
      />

      {/* Hair */}
      <Hair characterId={characterId} color={color} colorDark={colorDark} />

      {/* Head */}
      <div
        style={{
          position: 'absolute',
          top: 4 * PX,
          left: 7 * PX,
          width: 10 * PX,
          height: 8 * PX,
          background: 'var(--skin)',
        }}
      >
        {/* Eyes */}
        <Eyes characterId={characterId} state={state} />
        {/* Mouth */}
        <div
          style={{
            position: 'absolute',
            bottom: PX,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 2 * PX,
            height: PX,
            background:
              isFoundBug ? '#E74C3C' :
              state === 'please stop poking me' ? '#E74C3C' :
              '#D4836B',
          }}
        />
      </div>

      {/* Accessories per character */}
      <Accessories characterId={characterId} color={color} />

      {/* Body / Torso */}
      <div
        style={{
          position: 'absolute',
          top: 12 * PX,
          left: 6 * PX,
          width: 12 * PX,
          height: 8 * PX,
          background: color,
          borderBottom: `${PX}px solid ${colorDark}`,
        }}
      />

      {/* Arms / Hands */}
      <Hands characterId={characterId} color={color} isTyping={isTyping} />

      {/* Unique desk items per character */}
      <DeskItems characterId={characterId} />

      {/* Walking legs — only visible when walking */}
      {isWalking && (
        <div className="char-legs" style={{
          position: 'absolute',
          bottom: 0,
          left: 7 * PX,
          display: 'flex',
          justifyContent: 'space-between',
          width: 10 * PX,
        }}>
          <div className="char-leg char-leg-left" style={{
            width: 3 * PX,
            height: 4 * PX,
            background: colorDark,
          }} />
          <div className="char-leg char-leg-right" style={{
            width: 3 * PX,
            height: 4 * PX,
            background: colorDark,
          }} />
        </div>
      )}
    </div>
  );
}

function Hair({ characterId, color, colorDark }) {
  const styles = {
    position: 'absolute',
    left: 7 * PX,
    width: 10 * PX,
  };

  switch (characterId) {
    case 'orion':
      return (
        <div style={{ ...styles, top: 2 * PX, height: 4 * PX, background: colorDark }}>
          {/* Neat short hair */}
        </div>
      );
    case 'parker':
      return (
        <>
          <div style={{ ...styles, top: 2 * PX, height: 4 * PX, background: colorDark }} />
          {/* Wavy side hair */}
          <div style={{ position: 'absolute', top: 4 * PX, left: 5 * PX, width: 2 * PX, height: 6 * PX, background: colorDark }} />
          <div style={{ position: 'absolute', top: 4 * PX, right: 5 * PX, width: 2 * PX, height: 6 * PX, background: colorDark }} />
        </>
      );
    case 'devon':
      return (
        <>
          <div style={{ ...styles, top: 2 * PX, height: 4 * PX, background: colorDark }} />
          {/* Ahoge / sticking up hair */}
          <div style={{ position: 'absolute', top: 0, left: 13 * PX, width: 2 * PX, height: 3 * PX, background: color }} />
        </>
      );
    case 'quinn':
      return (
        <>
          <div style={{ ...styles, top: 2 * PX, height: 4 * PX, background: colorDark }} />
          {/* Bangs */}
          <div style={{ position: 'absolute', top: 3 * PX, left: 7 * PX, width: 10 * PX, height: 2 * PX, background: colorDark }} />
        </>
      );
    default:
      return <div style={{ ...styles, top: 2 * PX, height: 3 * PX, background: colorDark }} />;
  }
}

function Eyes({ characterId, state }) {
  const eyeSize = characterId === 'parker' ? 2 * PX : PX;
  const eyeColor = '#333';

  // Blink or special states
  if (state === 'idle') {
    return (
      <>
        <div style={{ position: 'absolute', top: 2 * PX, left: 2 * PX, width: eyeSize, height: eyeSize, background: eyeColor }} />
        <div style={{ position: 'absolute', top: 2 * PX, right: 2 * PX, width: eyeSize, height: eyeSize, background: eyeColor }} />
      </>
    );
  }

  if (state === 'please stop poking me') {
    // Annoyed squint
    return (
      <>
        <div style={{ position: 'absolute', top: 3 * PX, left: 2 * PX, width: eyeSize, height: PX, background: eyeColor }} />
        <div style={{ position: 'absolute', top: 3 * PX, right: 2 * PX, width: eyeSize, height: PX, background: eyeColor }} />
      </>
    );
  }

  return (
    <>
      <div style={{ position: 'absolute', top: 2 * PX, left: 2 * PX, width: eyeSize, height: eyeSize, background: eyeColor }} />
      <div style={{ position: 'absolute', top: 2 * PX, right: 2 * PX, width: eyeSize, height: eyeSize, background: eyeColor }} />
    </>
  );
}

function Accessories({ characterId, color }) {
  switch (characterId) {
    case 'orion':
      return (
        <>
          {/* Headset */}
          <div style={{ position: 'absolute', top: 4 * PX, left: 5 * PX, width: PX, height: 4 * PX, background: '#AAA' }} />
          <div style={{ position: 'absolute', top: 4 * PX, right: 5 * PX, width: PX, height: 4 * PX, background: '#AAA' }} />
          <div style={{ position: 'absolute', top: 2 * PX, left: 5 * PX, width: 14 * PX, height: PX, background: '#999' }} />
          {/* Tie */}
          <div style={{ position: 'absolute', top: 12 * PX, left: 11 * PX, width: 2 * PX, height: 4 * PX, background: '#E74C3C' }} />
        </>
      );
    case 'parker':
      return (
        <>
          {/* Glasses */}
          <div style={{ position: 'absolute', top: 5 * PX, left: 7 * PX, width: 4 * PX, height: 3 * PX, border: `${PX}px solid #666`, background: 'transparent' }} />
          <div style={{ position: 'absolute', top: 5 * PX, left: 13 * PX, width: 4 * PX, height: 3 * PX, border: `${PX}px solid #666`, background: 'transparent' }} />
          <div style={{ position: 'absolute', top: 6 * PX, left: 11 * PX, width: 2 * PX, height: PX, background: '#666' }} />
        </>
      );
    case 'devon':
      return (
        <>
          {/* Big headphones — pixel blocks, no borderRadius */}
          <div style={{ position: 'absolute', top: 3 * PX, left: 4 * PX, width: 3 * PX, height: 5 * PX, background: color }} />
          <div style={{ position: 'absolute', top: 3 * PX, right: 4 * PX, width: 3 * PX, height: 5 * PX, background: color }} />
          <div style={{ position: 'absolute', top: 1 * PX, left: 6 * PX, width: 12 * PX, height: 2 * PX, background: '#333' }} />
        </>
      );
    case 'quinn':
      return null; // Quinn's magnifying glass is a desk item
    default:
      return null;
  }
}

function Hands({ characterId, color, isTyping }) {
  return (
    <>
      <div
        className={isTyping ? 'char-hand-left' : ''}
        style={{
          position: 'absolute',
          top: 14 * PX,
          left: 3 * PX,
          width: 3 * PX,
          height: 3 * PX,
          background: 'var(--skin)',
        }}
      />
      <div
        className={isTyping ? 'char-hand-right' : ''}
        style={{
          position: 'absolute',
          top: 14 * PX,
          right: 3 * PX,
          width: 3 * PX,
          height: 3 * PX,
          background: 'var(--skin)',
        }}
      />
    </>
  );
}

function DeskItems({ characterId }) {
  // Tiny items rendered inside the sprite canvas
  return null; // Desk items are rendered by the Desk component
}
