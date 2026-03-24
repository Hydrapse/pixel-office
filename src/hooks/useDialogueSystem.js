import { useState, useEffect, useRef, useCallback } from 'react';
import { DIALOGUES } from '../data/dialogues';
import { CHARACTERS } from '../data/characters';

// Easter egg states that should NOT trigger dialogues
const BLOCKED_STATES = new Set([
  'need coffee',
  'rubber ducking',
  'please stop poking me',
]);

function mapPhaseToTimeOfDay(phase) {
  switch (phase) {
    case 'dawn': case 'day': return 'morning';
    case 'afternoon': return 'afternoon';
    case 'sunset': case 'evening': return 'evening';
    case 'night': return 'night';
    default: return 'afternoon';
  }
}

/**
 * useDialogueSystem — manages dialogue triggering, de-duplication, and playback.
 *
 * @param {Object} characterStates — { orion: 'delegating', devon: 'coding', ... }
 * @param {Object} options — { energyStates, executionStates, timePhase, config }
 * @returns {{ activeDialogue, dialogueLines }}
 *
 * activeDialogue: { speakerId, targetId, dialogueId } | null
 * dialogueLines: [{ characterId, text, active }] — currently visible lines
 */
export function useDialogueSystem(characterStates, options = {}) {
  const { energyStates, executionStates, timePhase, config = {} } = options;
  const { minInterval = 20000, maxInterval = 90000, cooldown = 300000 } = config;

  const [activeDialogue, setActiveDialogue] = useState(null);
  // dialogueLines: array of { characterId, text, visible }
  const [dialogueLines, setDialogueLines] = useState([]);
  const recentDialoguesRef = useRef(new Map()); // dialogueId → timestamp
  const timerRef = useRef(null);
  const playbackRef = useRef(null);

  // B-01 fix: use ref to avoid findMatches dependency on characterStates
  const statesRef = useRef(characterStates);
  useEffect(() => { statesRef.current = characterStates; }, [characterStates]);

  const optionsRef = useRef({ energyStates, executionStates, timePhase });
  useEffect(() => { optionsRef.current = { energyStates, executionStates, timePhase }; }, [energyStates, executionStates, timePhase]);

  // Store config values in a ref so the scheduling effect can read latest values
  const configRef = useRef({ minInterval, maxInterval, cooldown });
  useEffect(() => { configRef.current = { minInterval, maxInterval, cooldown }; }, [minInterval, maxInterval, cooldown]);

  // Extended filter check for mood, time-of-day, task context
  const passesExtendedFilters = useCallback((dialogue, speakerId, targetId) => {
    const { speakerMood, targetMood, timeOfDay, taskContext } = dialogue.trigger;
    const opts = optionsRef.current;

    // Mood check
    if (speakerMood) {
      const mood = opts.energyStates?.[speakerId]?.mood;
      if (mood !== speakerMood) return false;
    }
    if (targetMood) {
      const mood = opts.energyStates?.[targetId]?.mood;
      if (mood !== targetMood) return false;
    }

    // Time of day check
    if (timeOfDay) {
      const currentTOD = mapPhaseToTimeOfDay(opts.timePhase);
      if (!timeOfDay.includes(currentTOD)) return false;
    }

    // Task context check
    if (taskContext) {
      if (taskContext.anyExecuting) {
        const hasExecuting = Object.values(opts.executionStates || {}).some(s => s?.phase);
        if (!hasExecuting) return false;
      }
      if (taskContext.specificCharExecuting) {
        if (!opts.executionStates?.[taskContext.specificCharExecuting]?.phase) return false;
      }
    }

    return true;
  }, []);

  // Find matching dialogues for current states
  const findMatches = useCallback(() => {
    const charIds = Object.keys(statesRef.current);
    const matches = [];

    const cs = statesRef.current;
    const cd = configRef.current;

    // Check if any character is in a blocked state
    for (const state of Object.values(cs)) {
      if (BLOCKED_STATES.has(state)) return [];
    }

    for (const dialogue of DIALOGUES) {
      const { speaker, speakerState, target, targetState } = dialogue.trigger;

      // Skip recently used (cooldown)
      const lastUsed = recentDialoguesRef.current.get(dialogue.id);
      if (lastUsed && Date.now() - lastUsed < cd.cooldown) continue;

      if (speaker === '*') {
        // Wildcard speaker: try all pairs
        for (const s of charIds) {
          if (speakerState !== '*' && cs[s] !== speakerState) continue;
          for (const t of charIds) {
            if (t === s) continue;
            if (target !== '*' && t !== target) continue;
            if (targetState !== '*' && cs[t] !== targetState) continue;
            if (!passesExtendedFilters(dialogue, s, t)) continue;
            matches.push({ dialogue, speakerId: s, targetId: t });
          }
        }
      } else {
        // Specific speaker
        if (!cs[speaker]) continue;
        if (speakerState !== '*' && cs[speaker] !== speakerState) continue;

        if (target === '*') {
          // Any target
          for (const t of charIds) {
            if (t === speaker) continue;
            if (targetState !== '*' && cs[t] !== targetState) continue;
            if (!passesExtendedFilters(dialogue, speaker, t)) continue;
            matches.push({ dialogue, speakerId: speaker, targetId: t });
          }
        } else {
          if (!cs[target]) continue;
          if (targetState !== '*' && cs[target] !== targetState) continue;
          if (!passesExtendedFilters(dialogue, speaker, target)) continue;
          matches.push({ dialogue, speakerId: speaker, targetId: target });
        }
      }
    }

    return matches;
  }, [passesExtendedFilters]); // B-01 fix: reads from statesRef

  // Play a dialogue sequence
  const playDialogue = useCallback((match) => {
    const { dialogue, speakerId, targetId } = match;

    // Mark as recently used
    recentDialoguesRef.current.set(dialogue.id, Date.now());

    // Resolve $speaker/$target in lines
    const resolvedLines = dialogue.lines.map(line => ({
      characterId: line.from === '$speaker' ? speakerId : line.from === '$target' ? targetId : line.from,
      text: line.text,
    }));

    setActiveDialogue({ speakerId, targetId, dialogueId: dialogue.id });

    // Play lines sequentially
    let lineIndex = 0;
    const showLine = () => {
      if (lineIndex >= resolvedLines.length) {
        // All lines shown, wait 1s then trigger fade-out
        playbackRef.current = setTimeout(() => {
          // Set fading flag so DialogueBubble adds fadeout class
          setDialogueLines(prev => prev.map(l => ({ ...l, fading: true })));
          // After 300ms fade animation, clear everything
          playbackRef.current = setTimeout(() => {
            setActiveDialogue(null);
            setDialogueLines([]);
          }, 300);
        }, 1000);
        return;
      }

      const currentLine = resolvedLines[lineIndex];
      setDialogueLines(prev => {
        // Clear previous lines, show only current
        return [{ ...currentLine, active: true }];
      });

      lineIndex++;
      playbackRef.current = setTimeout(showLine, 2500);
    };

    showLine();
  }, []);

  // Periodic check: trigger dialogue
  useEffect(() => {
    const scheduleNext = () => {
      const cfg = configRef.current;
      const delay = cfg.minInterval + Math.random() * (cfg.maxInterval - cfg.minInterval);
      timerRef.current = setTimeout(() => {
        if (!activeDialogue) {
          const matches = findMatches();
          if (matches.length > 0) {
            // Priority sorting: higher priority first, then random among top
            matches.sort((a, b) => (b.dialogue.trigger.priority || 5) - (a.dialogue.trigger.priority || 5));
            const topPriority = matches[0].dialogue.trigger.priority || 5;
            const topMatches = matches.filter(m => (m.dialogue.trigger.priority || 5) === topPriority);
            const chosen = topMatches[Math.floor(Math.random() * topMatches.length)];
            playDialogue(chosen);
          }
        }
        scheduleNext();
      }, delay);
    };

    scheduleNext();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (playbackRef.current) clearTimeout(playbackRef.current);
    };
  }, [activeDialogue, findMatches, playDialogue]);

  // Clean up old entries from recentDialogues
  useEffect(() => {
    const cleanup = setInterval(() => {
      const now = Date.now();
      const cd = configRef.current;
      for (const [id, time] of recentDialoguesRef.current) {
        if (now - time > cd.cooldown) {
          recentDialoguesRef.current.delete(id);
        }
      }
    }, configRef.current.cooldown);
    return () => clearInterval(cleanup);
  }, []);

  return { activeDialogue, dialogueLines };
}

/**
 * Helper: determine arrow direction for a dialogue bubble.
 * Based on character positions.
 */
export function getDialogueDirection(speakerId, characterId) {
  const speakerData = CHARACTERS.find(c => c.id === speakerId);
  const charData = CHARACTERS.find(c => c.id === characterId);
  if (!speakerData || !charData) return 'right';

  // The bubble points toward the other character
  // If the other character is to the right, arrow points right
  if (speakerId === characterId) {
    // This character is speaking — point toward the target
    return null; // handled by caller
  }

  return charData.position.x < speakerData.position.x ? 'left' : 'right';
}
