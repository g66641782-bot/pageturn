import { useState, useEffect, useRef } from 'react';
import { Search, ChevronRight } from 'lucide-react';
import { TOCItem } from '../utils/tocExtractor';

interface Command {
  id: string;
  label: string;
  action: () => void;
  group?: string;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  tocItems: TOCItem[];
  onNavigate: (page: number) => void;
  onNightMode: () => void;
  onFocusMode: () => void;
  onExportNotes: () => void;
  onNewNotebookPage: () => void;
}

function flattenTOC(items: TOCItem[], depth = 0): { item: TOCItem; depth: number }[] {
  const result: { item: TOCItem; depth: number }[] = [];
  for (const item of items) {
    result.push({ item, depth });
    if (item.items) {
      result.push(...flattenTOC(item.items, depth + 1));
    }
  }
  return result;
}

function fuzzyMatch(query: string, text: string): boolean {
  const q = query.toLowerCase();
  const t = text.toLowerCase();
  if (t.includes(q)) return true;
  let qi = 0;
  for (let i = 0; i < t.length && qi < q.length; i++) {
    if (t[i] === q[qi]) qi++;
  }
  return qi === q.length;
}

export function CommandPalette({
  isOpen,
  onClose,
  tocItems,
  onNavigate,
  onNightMode,
  onFocusMode,
  onExportNotes,
  onNewNotebookPage,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const systemCommands: Command[] = [
    { id: 'night', label: 'Night mode', action: onNightMode, group: 'Mode' },
    { id: 'focus', label: 'Focus mode', action: onFocusMode, group: 'Mode' },
    { id: 'export', label: 'Export notes', action: onExportNotes, group: 'Actions' },
    { id: 'notebook', label: 'New notebook page', action: onNewNotebookPage, group: 'Actions' },
  ];

  const flatTOC = flattenTOC(tocItems);
  const tocCommands: Command[] = flatTOC
    .filter(({ item }) => item.pageNumber)
    .map(({ item, depth }) => ({
      id: `toc-${item.title}`,
      label: item.title,
      action: () => { onNavigate(item.pageNumber!); onClose(); },
      group: depth === 0 ? 'Chapter' : 'Section',
    }));

  const allCommands = [...systemCommands, ...tocCommands];
  const filtered = query
    ? allCommands.filter(cmd => fuzzyMatch(query, cmd.label))
    : allCommands;

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const el = listRef.current?.children[selectedIndex] as HTMLElement;
    el?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, isOpen]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(i => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      filtered[selectedIndex]?.action();
      onClose();
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/40 backdrop-blur-sm animate-in fade-in duration-100"
      onClick={onClose}
    >
      <div
        className="bg-popover border border-popover-border shadow-xl rounded-xl w-full max-w-lg mx-4 overflow-hidden animate-in zoom-in-95 slide-in-from-top-2 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Jump to chapter or run a command…"
            className="flex-1 bg-transparent border-none outline-none text-sm text-foreground placeholder:text-muted-foreground"
            data-testid="command-palette-input"
          />
          <kbd className="text-[10px] bg-muted border border-border px-1.5 py-0.5 rounded font-mono text-muted-foreground">Esc</kbd>
        </div>
        <div ref={listRef} className="overflow-y-auto max-h-72 py-1">
          {filtered.length === 0 ? (
            <div className="px-4 py-6 text-sm text-muted-foreground text-center">No results</div>
          ) : (
            filtered.map((cmd, idx) => (
              <button
                key={cmd.id}
                className={`w-full flex items-center justify-between px-4 py-2.5 text-sm text-left transition-colors ${idx === selectedIndex ? 'bg-accent/20 text-foreground' : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'}`}
                onClick={() => { cmd.action(); onClose(); }}
                onMouseEnter={() => setSelectedIndex(idx)}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate font-serif">{cmd.label}</span>
                </div>
                {cmd.group && (
                  <span className="text-[10px] font-mono text-muted-foreground/60 ml-4 shrink-0">{cmd.group}</span>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
