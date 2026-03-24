import { useState, useCallback, useEffect } from 'react';
import { soundManager } from '../audio/SoundManager';

export function useSound() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolumeState] = useState(soundManager.volume);
  const [isMuted, setIsMuted] = useState(soundManager.isMuted);

  const toggleMusic = useCallback(() => {
    if (soundManager.isPlaying) {
      soundManager.stopBGM();
      setIsPlaying(false);
    } else {
      soundManager.startBGM();
      setIsPlaying(true);
    }
  }, []);

  const playSFX = useCallback((type) => {
    soundManager.playSFX(type);
  }, []);

  const setVolume = useCallback((v) => {
    soundManager.setVolume(v);
    setVolumeState(v);
  }, []);

  const toggleMute = useCallback(() => {
    soundManager.toggleMute();
    setIsMuted(soundManager.isMuted);
  }, []);

  // Sync state on mount
  useEffect(() => {
    setIsPlaying(soundManager.isPlaying);
    setVolumeState(soundManager.volume);
    setIsMuted(soundManager.isMuted);
  }, []);

  return { isPlaying, volume, isMuted, toggleMusic, playSFX, setVolume, toggleMute };
}
