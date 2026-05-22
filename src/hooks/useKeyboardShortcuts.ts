import { useEffect } from 'react';

type Shortcuts = {
  [key: string]: () => void;
};

export function useKeyboardShortcuts(shortcuts: Shortcuts) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target as HTMLElement).isContentEditable
      ) {
        // allow escape to unfocus/close even if in input
        if (e.key === 'Escape' && shortcuts['Escape']) {
          shortcuts['Escape']();
          e.preventDefault();
        }
        return;
      }

      const key = [
        e.ctrlKey || e.metaKey ? 'Ctrl+' : '',
        e.shiftKey ? 'Shift+' : '',
        e.altKey ? 'Alt+' : '',
        e.key.length === 1 ? e.key.toUpperCase() : e.key
      ].join('');

      if (shortcuts[key] || shortcuts[e.key]) {
        const handler = shortcuts[key] || shortcuts[e.key];
        handler();
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);
}
