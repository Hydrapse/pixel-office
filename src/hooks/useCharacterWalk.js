import { useState, useCallback, useRef, useEffect } from 'react';
import { findPath, CHAR_HOME, IDLE_TARGETS, PATH_NODES } from '../data/walkPaths';

/**
 * Character walking system.
 * Drives characters to walk between path nodes with:
 * - Max 2 walkers at once
 * - 30s per-character cooldown
 * - No walking during task execution
 * - Automatic idle/meeting triggers
 */

const WALK_SPEED = 1.5; // px per frame at 60fps
const MAX_WALKERS = 2;
const COOLDOWN_MS = 30000;
const DEST_WAIT_MS = 2500; // wait at destination
const ARRIVAL_OFFSET = 8; // ±px random offset to prevent overlap

/** Small random offset so two characters don't overlap at the same node */
function jitter() {
  return (Math.random() - 0.5) * 2 * ARRIVAL_OFFSET;
}

const LOW_ENERGY_THRESHOLD = 20;

export function useCharacterWalk({ characterStates, executionStates, energyStates }) {
  // { [charId]: { x, y, facing, isWalking, target } | null }
  const [walkStates, setWalkStates] = useState({});
  const cooldownRef = useRef({}); // { [charId]: timestamp }
  const rafRef = useRef({});      // { [charId]: rafId }
  const walkingRef = useRef(new Set()); // currently walking charIds
  const prevStatesRef = useRef({});

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      Object.values(rafRef.current).forEach(id => cancelAnimationFrame(id));
    };
  }, []);

  const startWalk = useCallback((charId, targetNode) => {
    // Guards
    if (walkingRef.current.size >= MAX_WALKERS) return;
    if (walkingRef.current.has(charId)) return;
    if (Date.now() - (cooldownRef.current[charId] || 0) < COOLDOWN_MS) return;
    if (executionStates?.[charId]?.phase) return;

    const homeNode = CHAR_HOME[charId];
    if (!homeNode || !PATH_NODES[targetNode]) return;

    const waypoints = findPath(homeNode, targetNode);
    if (waypoints.length < 2) return;

    walkingRef.current.add(charId);

    // Animate through waypoints
    let wpIndex = 0;
    let x = waypoints[0].x;
    let y = waypoints[0].y;
    let facing = 'right';
    let phase = 'going'; // 'going' | 'waiting' | 'returning'
    let waitStart = 0;

    const returnWaypoints = [...waypoints].reverse();

    const animate = () => {
      const targetWaypoints = phase === 'returning' ? returnWaypoints : waypoints;
      const targetWP = targetWaypoints[wpIndex + 1];

      if (!targetWP) {
        if (phase === 'going') {
          // Arrived at destination — apply jitter to avoid overlap, then wait
          x += jitter();
          y += jitter();
          phase = 'waiting';
          waitStart = Date.now();
          setWalkStates(prev => ({
            ...prev,
            [charId]: { x, y, facing, isWalking: true, waiting: true },
          }));
          rafRef.current[charId] = requestAnimationFrame(animate);
          return;
        }
        if (phase === 'returning') {
          // Back home — done
          walkingRef.current.delete(charId);
          cooldownRef.current[charId] = Date.now();
          setWalkStates(prev => {
            const next = { ...prev };
            delete next[charId];
            return next;
          });
          delete rafRef.current[charId];
          return;
        }
      }

      if (phase === 'waiting') {
        if (Date.now() - waitStart >= DEST_WAIT_MS) {
          phase = 'returning';
          wpIndex = 0;
          x = returnWaypoints[0].x;
          y = returnWaypoints[0].y;
        }
        rafRef.current[charId] = requestAnimationFrame(animate);
        return;
      }

      // Move toward next waypoint
      const dx = targetWP.x - x;
      const dy = targetWP.y - y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < WALK_SPEED) {
        x = targetWP.x;
        y = targetWP.y;
        wpIndex++;
      } else {
        x += (dx / dist) * WALK_SPEED;
        y += (dy / dist) * WALK_SPEED;
      }

      // Determine facing
      if (Math.abs(dx) > 0.5) {
        facing = dx > 0 ? 'right' : 'left';
      }

      setWalkStates(prev => ({
        ...prev,
        [charId]: { x, y, facing, isWalking: true, waiting: false },
      }));

      rafRef.current[charId] = requestAnimationFrame(animate);
    };

    // Initial state
    setWalkStates(prev => ({
      ...prev,
      [charId]: { x: waypoints[0].x, y: waypoints[0].y, facing: 'right', isWalking: true, waiting: false },
    }));

    rafRef.current[charId] = requestAnimationFrame(animate);
  }, [executionStates]);

  // Auto-trigger walks on state changes
  useEffect(() => {
    if (!characterStates) return;

    for (const [charId, state] of Object.entries(characterStates)) {
      const prevState = prevStatesRef.current[charId];
      if (state === prevState) continue;

      // Don't walk if already walking or executing a task
      if (walkingRef.current.has(charId)) continue;
      if (executionStates?.[charId]?.phase) continue;

      if (state === 'idle' && Math.random() < 0.20) {
        const targets = IDLE_TARGETS[charId] || ['C'];
        const target = targets[Math.floor(Math.random() * targets.length)];
        startWalk(charId, target);
      }

      if (state === 'meeting' && Math.random() < 0.35) {
        startWalk(charId, 'W');
      }
    }

    prevStatesRef.current = { ...characterStates };
  }, [characterStates, executionStates, startWalk]);

  // Auto-walk to coffee machine when energy is low
  const prevEnergyRef = useRef({});
  useEffect(() => {
    if (!energyStates) return;

    for (const [charId, eState] of Object.entries(energyStates)) {
      const energy = eState?.energy;
      const prevEnergy = prevEnergyRef.current[charId];
      if (energy == null) continue;

      // Trigger only when energy first drops below threshold
      if (energy < LOW_ENERGY_THRESHOLD && (prevEnergy == null || prevEnergy >= LOW_ENERGY_THRESHOLD)) {
        if (!walkingRef.current.has(charId) && !executionStates?.[charId]?.phase) {
          startWalk(charId, 'C');
        }
      }
      prevEnergyRef.current[charId] = energy;
    }
  }, [energyStates, executionStates, startWalk]);

  return {
    walkStates,
    triggerWalk: startWalk,
  };
}
