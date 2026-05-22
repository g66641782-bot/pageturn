import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const shortcuts = [
  { key: '→ or Space', action: 'Next page' },
  { key: '←', action: 'Previous page' },
  { key: 'F', action: 'Toggle focus / reading mode' },
  { key: 'N', action: 'Toggle night mode' },
  { key: 'B', action: 'Bookmark current page' },
  { key: 'Ctrl+F', action: 'Open search' },
  { key: 'Ctrl+K', action: 'Open command palette' },
  { key: '[', action: 'Toggle left sidebar' },
  { key: ']', action: 'Toggle notebook panel' },
  { key: '+', action: 'Zoom in' },
  { key: '-', action: 'Zoom out' },
  { key: '0', action: 'Reset zoom to 100%' },
  { key: '?', action: 'Show this shortcuts guide' },
  { key: 'Esc', action: 'Close any open modal or panel' },
];

export function KeyboardShortcutsModal({ isOpen, onClose }: KeyboardShortcutsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-100"
      onClick={onClose}
    >
      <div
        className="bg-card border border-border shadow-xl rounded-xl w-full max-w-md mx-4 overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-serif font-semibold text-base">Keyboard Shortcuts</h2>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="p-4 grid grid-cols-1 gap-1 max-h-96 overflow-y-auto">
          {shortcuts.map(({ key, action }) => (
            <div key={key} className="flex items-center justify-between py-2 px-2 rounded-md hover:bg-muted/40">
              <span className="text-sm text-muted-foreground">{action}</span>
              <kbd className="text-xs bg-muted border border-border px-2 py-0.5 rounded font-mono text-foreground ml-4 shrink-0">
                {key}
              </kbd>
            </div>
          ))}
        </div>
        <div className="px-6 py-3 border-t border-border">
          <p className="text-xs text-muted-foreground">Press <kbd className="font-mono">?</kbd> anywhere to toggle this guide</p>
        </div>
      </div>
    </div>
  );
}
