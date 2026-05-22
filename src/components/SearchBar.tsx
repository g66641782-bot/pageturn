import { useState, useEffect, useRef } from 'react';
import { X, ChevronUp, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { PDFDocumentProxy } from 'pdfjs-dist';

interface SearchMatch {
  page: number;
  text: string;
  index: number;
}

interface SearchBarProps {
  isOpen: boolean;
  document: PDFDocumentProxy | null;
  onClose: () => void;
  onMatchesChange: (matches: SearchMatch[], currentIndex: number) => void;
  onNavigateToPage: (page: number) => void;
}

export function SearchBar({ isOpen, document, onClose, onMatchesChange, onNavigateToPage }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState<SearchMatch[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const pageTextCache = useRef<Map<number, string>>(new Map());

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
    if (!isOpen) {
      setQuery('');
      setMatches([]);
      setCurrentIndex(-1);
      onMatchesChange([], -1);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim() || !document) {
      setMatches([]);
      setCurrentIndex(-1);
      onMatchesChange([], -1);
      return;
    }

    const searchText = async () => {
      setIsSearching(true);
      const q = query.toLowerCase();
      const found: SearchMatch[] = [];
      let idx = 0;

      for (let pageNum = 1; pageNum <= document.numPages; pageNum++) {
        let text = pageTextCache.current.get(pageNum);
        if (!text) {
          try {
            const page = await document.getPage(pageNum);
            const content = await page.getTextContent();
            text = (content.items as any[]).map((item: any) => item.str).join(' ');
            pageTextCache.current.set(pageNum, text);
          } catch {
            continue;
          }
        }

        const lower = text.toLowerCase();
        let searchIdx = 0;
        while (true) {
          const pos = lower.indexOf(q, searchIdx);
          if (pos < 0) break;
          found.push({ page: pageNum, text: text.substring(pos, pos + q.length), index: idx++ });
          searchIdx = pos + 1;
        }
      }

      setMatches(found);
      const ci = found.length > 0 ? 0 : -1;
      setCurrentIndex(ci);
      onMatchesChange(found, ci);
      if (found.length > 0) {
        onNavigateToPage(found[0].page);
      }
      setIsSearching(false);
    };

    const timeout = setTimeout(searchText, 300);
    return () => clearTimeout(timeout);
  }, [query, document]);

  const navigateTo = (newIndex: number) => {
    if (matches.length === 0) return;
    const idx = ((newIndex % matches.length) + matches.length) % matches.length;
    setCurrentIndex(idx);
    onMatchesChange(matches, idx);
    onNavigateToPage(matches[idx].page);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'Enter') {
      if (e.shiftKey) navigateTo(currentIndex - 1);
      else navigateTo(currentIndex + 1);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="border-b border-border bg-card px-4 py-2 flex items-center gap-3 shadow-sm animate-in slide-in-from-top-1 duration-150">
      <div className="flex-1 flex items-center gap-2 max-w-md">
        <Input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search in document…"
          className="h-8 text-sm bg-background/50"
          data-testid="search-input"
        />
        {query && (
          <span className="text-xs text-muted-foreground whitespace-nowrap font-mono">
            {isSearching ? 'Searching…' : matches.length === 0 ? 'No results' : `${currentIndex + 1} of ${matches.length}`}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => navigateTo(currentIndex - 1)}
          disabled={matches.length === 0}
          title="Previous match"
        >
          <ChevronUp className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => navigateTo(currentIndex + 1)}
          disabled={matches.length === 0}
          title="Next match"
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={onClose}
          title="Close search (Esc)"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
