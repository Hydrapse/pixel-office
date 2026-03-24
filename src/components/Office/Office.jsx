import React from 'react';
import './Office.css';
import { Wall } from '../Furniture/Wall';
import { Floor } from '../Furniture/Floor';
import { Windows } from '../Furniture/Windows';
import { Door } from '../Furniture/Door';
import { Whiteboard } from '../Furniture/Whiteboard';
import { BulletinBoard } from '../Furniture/BulletinBoard';
import { CoffeeMachine } from '../Furniture/CoffeeMachine';
import { Plant } from '../Furniture/Plant';
import { TrashCan } from '../Furniture/TrashCan';
import { PackageBox } from '../Furniture/PackageBox';
import { Clock } from '../Clock/Clock';
import { LightingOverlay } from '../LightingOverlay/LightingOverlay';
import { Desk } from '../Character/Desk';
import { PixelRadio } from '../Furniture/PixelRadio';
import { OfficeCat } from '../OfficeCat/OfficeCat';
import { SprintBar } from '../SprintBar/SprintBar';
import { SprintTransition } from '../SprintBar/SprintTransition';
import { CHARACTERS } from '../../data/characters';

export function Office({
  children,
  onCoffeeClick,
  onWhiteboardClick,
  onWhiteboardMouseDown,
  onWhiteboardMouseUp,
  onCuckoo,
  coffeeActive,
  whiteboardOpen,
  phase,
  lightingProps,
  walkStates,
  weatherType,
  tasks,
  catState,
  catHearts,
  onCatClick,
  catColors,
  soundProps,
  sprintProps,
}) {
  return (
    <div className="office-container">
      <div className="office-scene">
        {/* Background layers */}
        <Wall />
        <Floor />
        <Windows phase={phase} weatherType={weatherType} />
        <Door />

        {/* Furniture */}
        <Whiteboard
          onClick={onWhiteboardClick}
          onMouseDown={onWhiteboardMouseDown}
          onMouseUp={onWhiteboardMouseUp}
          tasks={tasks}
        />
        <Clock onCuckoo={onCuckoo} />
        <BulletinBoard />
        <CoffeeMachine onClick={onCoffeeClick} active={coffeeActive} />
        <Plant size="large" x={100} y={48} />
        <Plant size="small" x={8} y={90} />
        <Plant size="small" x={126} y={90} />
        <TrashCan />
        <PackageBox />
        {soundProps && (
          <PixelRadio
            isPlaying={soundProps.isPlaying}
            volume={soundProps.volume}
            isMuted={soundProps.isMuted}
            onToggleMusic={soundProps.onToggleMusic}
            onSetVolume={soundProps.onSetVolume}
            onToggleMute={soundProps.onToggleMute}
          />
        )}

        {/* Office Cat */}
        {catState && (
          <OfficeCat
            catState={catState}
            hearts={catHearts}
            onCatClick={onCatClick}
            colors={catColors}
          />
        )}

        {/* Static desks — only rendered when the character is walking away */}
        {CHARACTERS.map(c => {
          const isWalking = walkStates && walkStates[c.id]?.isWalking;
          if (!isWalking) return null;
          return (
            <div
              key={`static-desk-${c.id}`}
              style={{
                position: 'absolute',
                left: c.position.x,
                top: c.position.y,
                zIndex: 15,
              }}
            >
              <Desk characterId={c.id} color={c.color} state="idle" />
            </div>
          );
        })}

        {/* Characters (passed as children) */}
        {children}

        {/* Lighting overlay */}
        {lightingProps && <LightingOverlay {...lightingProps} />}

        {/* Sprint Bar */}
        {sprintProps && (
          <>
            <SprintBar phases={sprintProps.phases} phaseIndex={sprintProps.phaseIndex} progress={sprintProps.progress} sprintCount={sprintProps.sprintCount} currentPhase={sprintProps.currentPhase} />
            {sprintProps.isTransitioning && <SprintTransition phase={sprintProps.currentPhase} />}
          </>
        )}
      </div>
    </div>
  );
}
