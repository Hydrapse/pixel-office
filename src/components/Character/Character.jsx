import React, { useState } from 'react';
import { CharacterSprite } from './CharacterSprite';
import { Desk } from './Desk';
import { StatusBubble } from '../StatusBubble/StatusBubble';
import { DialogueBubble } from '../DialogueBubble/DialogueBubble';
import { ProgressBar } from '../ProgressBar/ProgressBar';
import { CelebrationParticles } from '../CelebrationParticles/CelebrationParticles';
import { EnergyBar } from '../EnergyBar/EnergyBar';
import { useStatusCycle } from '../../hooks/useStatusCycle';
import './Character.css';

const PX = 4;

// CharacterWithRef — primary export with easter egg ref support
export function CharacterWithRef({ data, onClick, easterEggRef, dialogueLine, dialogueTargetId, executionState, walkState, energyState }) {
  const [isHovered, setIsHovered] = useState(false);
  const { currentState, setTemporaryOverride } = useStatusCycle(data.states);

  // Expose override to parent via ref-like callback
  React.useEffect(() => {
    if (easterEggRef) {
      easterEggRef.current = { setTemporaryOverride, currentState };
    }
  }, [easterEggRef, setTemporaryOverride, currentState]);

  const handleClick = (e) => {
    e.stopPropagation();
    if (isWalking) return; // Don't open panel while walking
    onClick(data, currentState, setTemporaryOverride);
  };

  // Walking state
  const isWalking = !!walkState?.isWalking;
  const currentX = isWalking ? walkState.x : data.position.x;
  const currentY = isWalking ? walkState.y : data.position.y;
  const facing = walkState?.facing || 'right';

  // Task execution phase animation class
  const execPhase = executionState?.phase;
  const phaseClass = execPhase === 'receiving' ? 'char-receiving'
    : execPhase === 'completing' ? 'char-completing'
    : '';

  // Build taskInfo for StatusBubble
  const taskInfo = execPhase ? {
    phase: execPhase,
    title: executionState.task?.title,
  } : null;

  return (
    <div
      className={`character-wrapper ${isHovered ? 'character-hovered' : ''} ${phaseClass} ${isWalking ? 'walking' : ''}`}
      style={{
        position: 'absolute',
        left: currentX,
        top: currentY,
        zIndex: 20 + Math.floor(currentY / PX),
        pointerEvents: isWalking ? 'none' : 'auto',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleClick}
    >
      {/* Hide desk when character is walking away */}
      {!isWalking && <Desk characterId={data.id} color={data.color} state={currentState} />}
      <div
        className="character-sprite-container"
        style={{
          transform: isWalking && facing === 'left' ? 'scaleX(-1)' : 'none',
        }}
      >
        <CharacterSprite
          characterId={data.id}
          color={data.color}
          colorDark={data.colorDark}
          state={currentState}
          isWalking={isWalking}
        />
      </div>
      {energyState && (
        <EnergyBar energy={energyState.energy} mood={energyState.mood} moodEmoji={energyState.moodEmoji} />
      )}
      <StatusBubble state={currentState} taskInfo={taskInfo} />
      <ProgressBar
        progress={executionState?.progress || 0}
        visible={execPhase === 'executing'}
      />
      <CelebrationParticles
        active={execPhase === 'completing'}
      />
      {dialogueLine && (
        <DialogueBubble
          characterId={data.id}
          line={dialogueLine}
          targetId={dialogueTargetId}
        />
      )}
    </div>
  );
}
