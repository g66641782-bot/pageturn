import { useState, useEffect } from 'react';
import { getStorageItem, setStorageItem } from '../utils/storage';

export function useReadingTimer(fileKey: string | null) {
  const [totalTimeMs, setTotalTimeMs] = useState(0);
  const [sessionTimeMs, setSessionTimeMs] = useState(0);

  useEffect(() => {
    if (!fileKey) return;

    const stats = getStorageItem(`reading_stats_${fileKey}`, { totalTimeMs: 0 });
    setTotalTimeMs(stats.totalTimeMs);

    let lastTick = Date.now();
    let idleTimeout: any;

    const handleInteraction = () => {
      clearTimeout(idleTimeout);
      idleTimeout = setTimeout(() => {
        // Stop tracking after 3 min idle
      }, 3 * 60 * 1000);
    };

    window.addEventListener('mousemove', handleInteraction);
    window.addEventListener('keydown', handleInteraction);
    handleInteraction();

    const interval = setInterval(() => {
      const now = Date.now();
      const delta = now - lastTick;
      lastTick = now;
      
      setSessionTimeMs(prev => prev + delta);
      setTotalTimeMs(prev => {
        const next = prev + delta;
        setStorageItem(`reading_stats_${fileKey}`, { ...stats, totalTimeMs: next });
        return next;
      });

    }, 1000);

    return () => {
      clearInterval(interval);
      clearTimeout(idleTimeout);
      window.removeEventListener('mousemove', handleInteraction);
      window.removeEventListener('keydown', handleInteraction);
    };
  }, [fileKey]);

  return { totalTimeMs, sessionTimeMs };
}
