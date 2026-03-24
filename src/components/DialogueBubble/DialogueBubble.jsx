import React, { useState, useEffect } from 'react';
import { CHARACTERS } from '../../data/characters';
import './DialogueBubble.css';

/**
 * DialogueBubble — shows a dialogue line with typewriter effect.
 *
 * Props:
 *   characterId: who this bubble belongs to (the current character wrapper)
 *   line: { characterId: who is speaking, text }
 *   targetId: the other character in the conversation
 */
export function DialogueBubble({ characterId, line, targetId }) {
  // Only show bubble on the speaking character
  if (line.characterId !== characterId) return null;

  // Determine direction: arrow points toward the target
  const speakerData = CHARACTERS.find(c => c.id === characterId);
  const targetData = CHARACTERS.find(c => c.id === targetId);

  let direction = 'right';
  if (speakerData && targetData) {
    direction = targetData.position.x > speakerData.position.x ? 'right' : 'left';
  }

  return (
    <div className={`dialogue-bubble point-${direction}${line.fading ? ' dialogue-fadeout' : ''}`}>
      {direction === 'left' && <div className="dialogue-arrow-left" />}
      <div className="dialogue-content">
        <TypewriterText text={line.text} />
      </div>
      {direction === 'right' && <div className="dialogue-arrow-right" />}
    </div>
  );
}

/**
 * TypewriterText — reveals text character by character.
 */
function TypewriterText({ text }) {
  const [displayed, setDisplayed] = useState('');

  useEffect(() => {
    setDisplayed('');
    let i = 0;
    const id = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) {
        clearInterval(id);
      }
    }, 80);
    return () => clearInterval(id);
  }, [text]);

  return <span>{displayed}</span>;
}
