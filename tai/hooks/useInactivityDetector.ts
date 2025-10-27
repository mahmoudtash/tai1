import { useEffect, useRef } from 'react';

const INACTIVITY_TIMEOUT = 10 * 60 * 1000; // 10 minutes

export function useInactivityDetector(onInactive: () => void, onActive: () => void) {
  const timeoutId = useRef<number | null>(null);
  const wasInactive = useRef(false);

  useEffect(() => {
    const events = ['mousemove', 'keydown', 'mousedown', 'touchstart'];

    const resetTimer = () => {
      if (wasInactive.current) {
        onActive();
        wasInactive.current = false;
      }
      
      if (timeoutId.current) {
        clearTimeout(timeoutId.current);
      }
      
      timeoutId.current = window.setTimeout(() => {
        onInactive();
        wasInactive.current = true;
      }, INACTIVITY_TIMEOUT);
    };

    events.forEach(event => {
      window.addEventListener(event, resetTimer);
    });

    resetTimer(); // Initial setup

    return () => {
      if (timeoutId.current) {
        clearTimeout(timeoutId.current);
      }
      events.forEach(event => {
        window.removeEventListener(event, resetTimer);
      });
    };
  }, [onInactive, onActive]);
}