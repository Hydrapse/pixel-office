import { useState, useCallback, useRef, useEffect } from 'react';

/**
 * Task Execution Engine — drives the visual lifecycle of user-created tasks.
 *
 * State machine per character:
 *   null → receiving(1s) → executing(~12s) → completing(1.5s) → null
 *
 * Only user tasks (U- prefix) trigger this flow.
 * Preset tasks (T- prefix) keep their original triggerState behaviour.
 *
 * Fixes applied:
 * - B-02: Synchronous guard via timersRef before side effects
 * - B-03: Throttled progress updates (every 500ms instead of every frame)
 * - B-05: Accepts walkStates, skips execution if character is walking
 */

const ROLE_WORK_STATE = {
  devon: 'coding',
  quinn: 'testing',
  parker: 'planning',
  orion: 'reviewing',
};

const PHASE_DURATION = {
  receiving: 1000,
  completing: 1500,
};

const DEFAULT_EXEC_MS = 12000; // 12s demo execution
const PROGRESS_THROTTLE_MS = 500; // B-03 fix: update state every 500ms, not every frame

export function useTaskExecution({ tasks, charRefs, completeTask, moveTask, walkStates }) {
  // { [characterId]: { phase, task, progress, startTime } }
  const [executionStates, setExecutionStates] = useState({});
  const timersRef = useRef({});
  const knownTaskIdsRef = useRef(new Set(tasks.map(t => t.id)));

  // Detect newly added user tasks
  useEffect(() => {
    const currentIds = new Set(tasks.map(t => t.id));
    for (const t of tasks) {
      if (
        t.id.startsWith('U-') &&
        !knownTaskIdsRef.current.has(t.id) &&
        t.column === 'todo'
      ) {
        startExecution(t);
      }
    }
    knownTaskIdsRef.current = currentIds;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      Object.values(timersRef.current).forEach(t => {
        clearTimeout(t.phaseTimer);
        clearInterval(t.progressInterval);
      });
    };
  }, []);

  const startExecution = useCallback((task) => {
    const charId = task.assignee;

    // B-02 fix: synchronous guard BEFORE any side effects
    if (timersRef.current[charId]) return;

    // B-05 fix: don't start if character is walking
    if (walkStates?.[charId]?.isWalking) return;

    // Reserve the slot immediately
    timersRef.current[charId] = { phaseTimer: null, progressInterval: null };

    // Phase 1: RECEIVING
    setExecutionStates(prev => ({
      ...prev,
      [charId]: { phase: 'receiving', task, progress: 0, startTime: Date.now() },
    }));

    const ref = charRefs.current[charId]?.current;
    if (ref?.setTemporaryOverride) {
      ref.setTemporaryOverride('receiving', PHASE_DURATION.receiving);
    }

    moveTask(task.id, 'doing');

    // After receiving → executing
    timersRef.current[charId].phaseTimer = setTimeout(() => {
      beginExecuting(charId, task);
    }, PHASE_DURATION.receiving);
  }, [charRefs, moveTask, walkStates]);

  const beginExecuting = useCallback((charId, task) => {
    const workState = ROLE_WORK_STATE[charId] || 'coding';
    const execDuration = DEFAULT_EXEC_MS;

    const ref = charRefs.current[charId]?.current;
    if (ref?.setTemporaryOverride) {
      ref.setTemporaryOverride(workState, execDuration);
    }

    const startTime = Date.now();

    setExecutionStates(prev => ({
      ...prev,
      [charId]: { phase: 'executing', task, progress: 0, startTime },
    }));

    // B-03 fix: throttled progress via setInterval instead of RAF every frame
    const progressInterval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(100, Math.round((elapsed / execDuration) * 100));

      setExecutionStates(prev => {
        if (prev[charId]?.phase !== 'executing') return prev;
        return { ...prev, [charId]: { ...prev[charId], progress } };
      });
    }, PROGRESS_THROTTLE_MS);

    // After executing → completing
    const phaseTimer = setTimeout(() => {
      clearInterval(progressInterval);
      beginCompleting(charId, task);
    }, execDuration);

    timersRef.current[charId] = { phaseTimer, progressInterval };
  }, [charRefs]);

  const beginCompleting = useCallback((charId, task) => {
    const ref = charRefs.current[charId]?.current;
    if (ref?.setTemporaryOverride) {
      ref.setTemporaryOverride('completing', PHASE_DURATION.completing);
    }

    completeTask(task.id);

    setExecutionStates(prev => ({
      ...prev,
      [charId]: { phase: 'completing', task, progress: 100, startTime: Date.now() },
    }));

    // After completing → idle
    const phaseTimer = setTimeout(() => {
      setExecutionStates(prev => {
        const next = { ...prev };
        delete next[charId];
        return next;
      });
      // B-02 fix: clean up timersRef so the slot is freed for next task
      delete timersRef.current[charId];
    }, PHASE_DURATION.completing);

    timersRef.current[charId] = { phaseTimer, progressInterval: null };
  }, [charRefs, completeTask]);

  return {
    executionStates,
    startTaskExecution: startExecution,
  };
}
