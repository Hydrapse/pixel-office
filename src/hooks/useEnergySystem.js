import { useState, useEffect, useCallback, useRef } from 'react';
import { CHARACTERS } from '../data/characters';

/**
 * Energy & Mood System — Feature A from COMPLEX_FEATURES_SPEC.md
 *
 * Each character has:
 * - energy (0-100): consumed by work states, recovered during idle/coffee
 * - mood: happy | neutral | stressed | exhausted (derived from energy)
 * - speedModifier: affects task execution speed
 */

const ENERGY_RATES = {
  coding:     -0.25,
  debugging:  -0.35,
  testing:    -0.20,
  thinking:   -0.15,
  planning:   -0.10,
  reviewing:  -0.10,
  meeting:    -0.05,
  delegating: -0.08,
  idle:       +0.08,
  'found-bug': -0.10,
  // Walking/special states
  walking:    +0.03,
  receiving:  -0.05,
  completing: +0.20,
  'need coffee': 0,
  'rubber ducking': +0.05,
  'please stop poking me': -0.15,
};

const MOOD_THRESHOLDS = [
  { min: 70, mood: 'happy',     emoji: '😊', speedMod: 1.15 },
  { min: 40, mood: 'neutral',   emoji: '😐', speedMod: 1.0 },
  { min: 20, mood: 'stressed',  emoji: '😰', speedMod: 0.85 },
  { min: 0,  mood: 'exhausted', emoji: '😴', speedMod: 0.65 },
];

function calcMood(energy) {
  for (const t of MOOD_THRESHOLDS) {
    if (energy >= t.min) return t;
  }
  return MOOD_THRESHOLDS[MOOD_THRESHOLDS.length - 1];
}

function initEnergyStates() {
  const states = {};
  for (const c of CHARACTERS) {
    const initial = 70 + Math.random() * 20; // 70-90 random start
    const moodInfo = calcMood(initial);
    states[c.id] = {
      energy: initial,
      mood: moodInfo.mood,
      moodEmoji: moodInfo.emoji,
      speedModifier: moodInfo.speedMod,
      lastCoffeeTime: 0,
    };
  }
  return states;
}

const COFFEE_BOOST = 30;
const COFFEE_COOLDOWN = 30000; // 30s

export function useEnergySystem(characterStates) {
  const [energyStates, setEnergyStates] = useState(initEnergyStates);
  const statesRef = useRef(characterStates);

  useEffect(() => { statesRef.current = characterStates; }, [characterStates]);

  // Tick every second
  useEffect(() => {
    const interval = setInterval(() => {
      const cs = statesRef.current;

      setEnergyStates(prev => {
        const next = {};
        let changed = false;

        for (const [charId, es] of Object.entries(prev)) {
          const state = cs[charId] || 'idle';
          const rate = ENERGY_RATES[state] ?? 0;
          const newEnergy = Math.max(0, Math.min(100, es.energy + rate));

          if (Math.abs(newEnergy - es.energy) < 0.001) {
            next[charId] = es;
            continue;
          }

          changed = true;
          const moodInfo = calcMood(newEnergy);
          next[charId] = {
            ...es,
            energy: newEnergy,
            mood: moodInfo.mood,
            moodEmoji: moodInfo.emoji,
            speedModifier: moodInfo.speedMod,
          };
        }

        return changed ? next : prev;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Coffee boost
  const drinkCoffee = useCallback((charId) => {
    setEnergyStates(prev => {
      const es = prev[charId];
      if (!es) return prev;
      if (Date.now() - es.lastCoffeeTime < COFFEE_COOLDOWN) return prev;

      const newEnergy = Math.min(100, es.energy + COFFEE_BOOST);
      const moodInfo = calcMood(newEnergy);
      return {
        ...prev,
        [charId]: {
          ...es,
          energy: newEnergy,
          mood: moodInfo.mood,
          moodEmoji: moodInfo.emoji,
          speedModifier: moodInfo.speedMod,
          lastCoffeeTime: Date.now(),
        },
      };
    });
  }, []);

  // Characters needing coffee (energy < 20)
  const needsCoffee = useCallback((charId) => {
    const es = energyStates[charId];
    if (!es) return false;
    return es.energy < 20 && Date.now() - es.lastCoffeeTime >= COFFEE_COOLDOWN;
  }, [energyStates]);

  return { energyStates, drinkCoffee, needsCoffee };
}
