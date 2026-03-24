import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Office } from './components/Office/Office';
import { CharacterWithRef } from './components/Character/Character';
import { InfoPanel } from './components/InfoPanel/InfoPanel';
import { WhiteboardOverlay } from './components/WhiteboardOverlay/WhiteboardOverlay';
import { TaskBoard } from './components/TaskBoard/TaskBoard';
import { CHARACTERS } from './data/characters';
import { useEasterEggs } from './hooks/useEasterEggs';
import { useDayNightCycle } from './hooks/useDayNightCycle';
import { useDialogueSystem } from './hooks/useDialogueSystem';
import { useTaskBoard } from './hooks/useTaskBoard';
import { useTaskExecution } from './hooks/useTaskExecution';
import { useCharacterWalk } from './hooks/useCharacterWalk';
import { useEnergySystem } from './hooks/useEnergySystem';
import { useTheme } from './hooks/useTheme';
import { useWeather } from './hooks/useWeather';
import { useSound } from './hooks/useSound';
import { useCatBehavior } from './hooks/useCatBehavior';
import { ThemePicker } from './components/ThemePicker/ThemePicker';
import { useAchievements } from './hooks/useAchievements';
import { useSprintCycle } from './hooks/useSprintCycle';
import { AchievementIcon } from './components/Achievements/AchievementIcon';
import { AchievementPanel } from './components/Achievements/AchievementPanel';
import { AchievementToast } from './components/Achievements/AchievementToast';
import './App.css';

export default function App() {
  const [selectedChar, setSelectedChar] = useState(null);
  const [selectedState, setSelectedState] = useState(null);
  const [overrideSetter, setOverrideSetter] = useState(null);
  const [whiteboardOpen, setWhiteboardOpen] = useState(false);
  const [taskBoardOpen, setTaskBoardOpen] = useState(false);
  const [taskBoardOrigin, setTaskBoardOrigin] = useState(null);
  const [coffeeActive, setCoffeeActive] = useState(false);
  const [duckBounce, setDuckBounce] = useState(false);
  const [yawnActive, setYawnActive] = useState(false);
  const [characterStates, setCharacterStates] = useState({});

  const { trackClick, getIdleTime, resetIdle } = useEasterEggs();
  const dayNight = useDayNightCycle();
  const { tasks, completeTask, addTask, moveTask, stats } = useTaskBoard(characterStates);
  const { energyStates, drinkCoffee } = useEnergySystem(characterStates);
  const charRefs = useRef({});

  // New feature hooks
  const { currentTheme, setTheme, themes } = useTheme();
  const { weatherType } = useWeather();
  const { isPlaying, volume, isMuted, toggleMusic, playSFX, setVolume, toggleMute } = useSound();

  // Character walking system — idle/meeting triggers (initialized first for walkStates ref)
  const { walkStates } = useCharacterWalk({
    characterStates, executionStates: {},  // initial pass; updated below via ref
    energyStates,
  });

  // Task execution engine — B-05 fix: receives walkStates to prevent walk+task conflict
  const { executionStates } = useTaskExecution({
    tasks, charRefs, completeTask, moveTask, walkStates,
  });

  // Enhanced dialogue system (with mood/time/task awareness)
  const { activeDialogue, dialogueLines } = useDialogueSystem(characterStates, {
    energyStates,
    executionStates,
    timePhase: dayNight.phase,
    config: { minInterval: 20000, maxInterval: 90000, cooldown: 300000 },
  });

  // Office cat behavior
  const { catState, hearts, handleCatClick, colors: catColors } = useCatBehavior({ charRefs });

  const { track, achievements, unlockedCount, totalCount, lastUnlocked, dismissToast } = useAchievements();
  const [achievementPanelOpen, setAchievementPanelOpen] = useState(false);
  const sprint = useSprintCycle();

  const idleTimerRef = useRef(null);
  const clickedCharsRef = useRef(new Set());

  // Initialize character refs
  CHARACTERS.forEach((c) => {
    if (!charRefs.current[c.id]) {
      charRefs.current[c.id] = { current: null };
    }
  });

  // Handle character click
  const handleCharClick = useCallback((charData, state, setOverride) => {
    resetIdle();
    playSFX('click');
    track('char_clicks');

    // Track unique character clicks for achievement
    if (!clickedCharsRef.current.has(charData.id)) {
      clickedCharsRef.current.add(charData.id);
      track('unique_chars_clicked');
    }

    // Easter egg: Orion 5 rapid clicks
    if (charData.id === 'orion') {
      const count = trackClick('orion');
      if (count >= 5 && setOverride) {
        track('orion_angry');
        setOverride('please stop poking me', 5000);
        setSelectedChar(null);
        return;
      }
    }

    setSelectedChar(charData);
    setSelectedState(state);
    setOverrideSetter(() => setOverride);
  }, [trackClick, resetIdle]);

  // Close info panel
  const handleClosePanel = useCallback(() => {
    setSelectedChar(null);
    setSelectedState(null);
    setOverrideSetter(null);
  }, []);

  // Coffee machine — lowest-energy character gets the boost and reacts
  const handleCoffeeClick = useCallback((e) => {
    e.stopPropagation();
    resetIdle();
    playSFX('coffee-pour');
    track('coffee_clicks');
    setCoffeeActive(true);

    // Find the character with the lowest energy
    let lowestId = 'devon';
    let lowestEnergy = Infinity;
    for (const c of CHARACTERS) {
      const currentEnergy = energyStates[c.id]?.energy ?? 100;
      if (currentEnergy < lowestEnergy) {
        lowestEnergy = currentEnergy;
        lowestId = c.id;
      }
    }

    // The most-tired character reacts visually
    const reactRef = charRefs.current[lowestId]?.current;
    if (reactRef?.setTemporaryOverride) {
      reactRef.setTemporaryOverride('need coffee', 4000);
    }

    // Only the lowest-energy character gets the coffee boost
    drinkCoffee(lowestId);

    setTimeout(() => setCoffeeActive(false), 4000);
  }, [resetIdle, drinkCoffee, energyStates]);

  // Whiteboard click → open TaskBoard; long press → original TODO
  const wbTimerRef = useRef(null);
  const wbLongRef = useRef(false);

  const handleWhiteboardClick = useCallback((e) => {
    e.stopPropagation();
    resetIdle();
    // Normal click opens task board
    if (!wbLongRef.current) {
      // Capture whiteboard position for transform-origin animation
      const el = e.currentTarget;
      if (el) {
        const rect = el.getBoundingClientRect();
        setTaskBoardOrigin({
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        });
      }
      setTaskBoardOpen(true);
    }
    wbLongRef.current = false;
  }, [resetIdle]);

  const handleWhiteboardMouseDown = useCallback(() => {
    wbLongRef.current = false;
    wbTimerRef.current = setTimeout(() => {
      wbLongRef.current = true;
      track('whiteboard_opened');
      setWhiteboardOpen(true);
    }, 600);
  }, [track]);

  const handleWhiteboardMouseUp = useCallback(() => {
    if (wbTimerRef.current) {
      clearTimeout(wbTimerRef.current);
      wbTimerRef.current = null;
    }
  }, []);

  // Duck easter egg (click on Devon's desk area)
  const handleDuckClick = useCallback(() => {
    resetIdle();
    track('duck_clicks');
    setDuckBounce(true);
    const devonRef = charRefs.current.devon?.current;
    if (devonRef?.setTemporaryOverride) {
      devonRef.setTemporaryOverride('rubber ducking', 4000);
    }
    setTimeout(() => setDuckBounce(false), 2000);
  }, [resetIdle]);

  // Cuckoo clock easter egg — Parker looks at the clock on the hour
  const handleCuckoo = useCallback(() => {
    track('cuckoo_seen');
    const parkerRef = charRefs.current.parker?.current;
    if (parkerRef?.setTemporaryOverride) {
      parkerRef.setTemporaryOverride('idle', 3000);
    }
  }, [track]);

  // Idle yawn easter egg (30s no interaction)
  useEffect(() => {
    const checkIdle = () => {
      if (getIdleTime() > 30000 && !yawnActive) {
        setYawnActive(true);
        // Random character yawns
        const randomRef = charRefs.current[
          ['orion', 'parker', 'devon', 'quinn'][Math.floor(Math.random() * 4)]
        ]?.current;
        if (randomRef?.setTemporaryOverride) {
          randomRef.setTemporaryOverride('idle', 5000);
        }
        setTimeout(() => setYawnActive(false), 6000);
      }
    };

    idleTimerRef.current = setInterval(checkIdle, 5000);
    return () => clearInterval(idleTimerRef.current);
  }, [getIdleTime, yawnActive]);

  // Collect character states for dialogue system
  useEffect(() => {
    const collectStates = () => {
      const states = {};
      for (const c of CHARACTERS) {
        const ref = charRefs.current[c.id]?.current;
        if (ref?.currentState) {
          states[c.id] = ref.currentState;
        }
      }
      setCharacterStates(prev => {
        // Only update if changed
        const changed = CHARACTERS.some(c => prev[c.id] !== states[c.id]);
        return changed ? states : prev;
      });
    };
    const id = setInterval(collectStates, 2000);
    return () => clearInterval(id);
  }, []);

  // Listen for duck clicks globally
  useEffect(() => {
    const handleClick = (e) => {
      if (e.target.closest('[data-easter="duck"]')) {
        handleDuckClick();
      }
      if (e.target.closest('[data-easter="flag"]')) {
        // Quinn flag easter egg
        const quinnRef = charRefs.current.quinn?.current;
        if (quinnRef?.setTemporaryOverride) {
          quinnRef.setTemporaryOverride('found-bug', 4000);
        }
      }
      resetIdle();
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [handleDuckClick, resetIdle]);

  // Achievement: track dialogue triggers
  const prevDialogueRef = useRef(null);
  useEffect(() => {
    if (activeDialogue && activeDialogue !== prevDialogueRef.current) {
      prevDialogueRef.current = activeDialogue;
      track('dialogues_triggered');
    }
  }, [activeDialogue, track]);

  // Achievement: track Quinn found-bug state
  const prevQuinnStateRef = useRef(null);
  useEffect(() => {
    const quinnState = characterStates.quinn;
    if (quinnState === 'found-bug' && prevQuinnStateRef.current !== 'found-bug') {
      track('quinn_found_bug');
    }
    prevQuinnStateRef.current = quinnState;
  }, [characterStates.quinn, track]);

  // Achievement: track day/night visits
  const trackedPhasesRef = useRef(new Set());
  useEffect(() => {
    const phase = dayNight.phase;
    if (phase === 'night' && !trackedPhasesRef.current.has('night')) {
      trackedPhasesRef.current.add('night');
      track('night_visits');
    }
    if (phase === 'dawn' && !trackedPhasesRef.current.has('dawn')) {
      trackedPhasesRef.current.add('dawn');
      track('dawn_visits');
    }
  }, [dayNight.phase, track]);

  return (
    <div className="app">
      <Office
        onCoffeeClick={handleCoffeeClick}
        onWhiteboardClick={handleWhiteboardClick}
        onWhiteboardMouseDown={handleWhiteboardMouseDown}
        onWhiteboardMouseUp={handleWhiteboardMouseUp}
        onCuckoo={handleCuckoo}
        coffeeActive={coffeeActive}
        whiteboardOpen={whiteboardOpen}
        phase={dayNight.phase}
        lightingProps={dayNight}
        walkStates={walkStates}
        weatherType={weatherType}
        tasks={tasks}
        catState={catState}
        catHearts={hearts}
        onCatClick={handleCatClick}
        catColors={catColors}
        soundProps={{ isPlaying, volume, isMuted, onToggleMusic: toggleMusic, onSetVolume: setVolume, onToggleMute: toggleMute }}
        sprintProps={sprint}
      >
        {CHARACTERS.map((charData) => {
          // Find active dialogue line for this character
          const activeLine = dialogueLines.length > 0 && activeDialogue
            ? dialogueLines.find(l => l.characterId === charData.id)
            : null;
          const dialogueTargetId = activeDialogue
            ? (charData.id === activeDialogue.speakerId ? activeDialogue.targetId : activeDialogue.speakerId)
            : null;

          return (
            <CharacterWithRef
              key={charData.id}
              data={charData}
              onClick={handleCharClick}
              easterEggRef={charRefs.current[charData.id]}
              dialogueLine={activeLine}
              dialogueTargetId={dialogueTargetId}
              executionState={executionStates[charData.id] || null}
              walkState={walkStates[charData.id] || null}
              energyState={energyStates[charData.id] || null}
            />
          );
        })}

        {/* Info Panel - inside office scene for correct positioning */}
        {selectedChar && (
          <InfoPanel
            character={selectedChar}
            currentState={selectedState}
            onClose={handleClosePanel}
            position={selectedChar.position}
          />
        )}
      </Office>

      {/* Task Board Overlay */}
      {taskBoardOpen && (
        <TaskBoard
          tasks={tasks}
          stats={stats}
          onComplete={(id) => { completeTask(id); track('tasks_completed'); }}
          onAddTask={(task) => { addTask(task); track('tasks_created'); }}
          onClose={() => setTaskBoardOpen(false)}
          origin={taskBoardOrigin}
          activeCount={Object.values(executionStates).filter(s => s?.phase).length}
        />
      )}

      {/* Whiteboard Overlay (long-press easter egg) */}
      {whiteboardOpen && (
        <WhiteboardOverlay onClose={() => setWhiteboardOpen(false)} />
      )}

      {/* Duck bounce indicator */}
      {duckBounce && (
        <div className="duck-speech">🦆 嘎？</div>
      )}

      {/* Achievement System */}
      <AchievementIcon unlockedCount={unlockedCount} totalCount={totalCount} onClick={() => setAchievementPanelOpen(true)} />
      {achievementPanelOpen && <AchievementPanel achievements={achievements} onClose={() => setAchievementPanelOpen(false)} />}
      {lastUnlocked && <AchievementToast achievement={lastUnlocked} onDismiss={dismissToast} />}

      {/* Theme Picker */}
      <ThemePicker currentTheme={currentTheme} setTheme={setTheme} themes={themes} />

      {/* Title watermark */}
      <div className="title-watermark">Pixel Office</div>
    </div>
  );
}
