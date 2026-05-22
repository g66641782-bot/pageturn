import { useState, useEffect, useRef } from 'react';
import { Highlighter, BookOpen, Copy, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SelectionToolbarProps {
  selectedText: string;
  selectionPage: number;
  visible: boolean;
  onHighlight: () => void;
  onAddToNotebook: () => void;
  onClose: () => void;
}

export function SelectionToolbar({
  selectedText,
  selectionPage,
  visible,
  onHighlight,
  onAddToNotebook,
  onClose,
}: SelectionToolbarProps) {
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!visible || !selectedText) {
      setPosition(null);
      return;
    }

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    if (!rect.width && !rect.height) return;

    setPosition({
      x: rect.left + rect.width / 2,
      y: rect.top - 8,
    });
  }, [visible, selectedText]);

  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.document.addEventListener('mousedown', handleMouseDown);
    return () => window.document.removeEventListener('mousedown', handleMouseDown);
  }, [onClose]);

  if (!position || !visible || !selectedText) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedText);
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 1500);
    } catch {
      // fallback
    }
  };

  const handleDefine = () => {
    const word = selectedText.trim().split(/\s+/)[0];
    window.open(`https://www.merriam-webster.com/dictionary/${encodeURIComponent(word)}`, '_blank');
  };

  return (
    <div
      ref={toolbarRef}
      className="fixed z-50 flex items-center gap-0.5 bg-popover border border-popover-border shadow-lg rounded-full px-2 py-1.5 animate-in fade-in zoom-in-95 duration-100"
      style={{
        left: position.x,
        top: position.y,
        transform: 'translate(-50%, -100%)',
      }}
      onMouseDown={(e) => e.preventDefault()}
    >
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 rounded-full"
        title="Highlight"
        onClick={() => { onHighlight(); onClose(); }}
      >
        <Highlighter className="h-3.5 w-3.5 text-yellow-600" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 rounded-full"
        title="Add to notebook"
        onClick={() => { onAddToNotebook(); onClose(); }}
      >
        <BookOpen className="h-3.5 w-3.5 text-primary" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 rounded-full relative"
        title={copyFeedback ? 'Copied!' : 'Copy'}
        onClick={handleCopy}
      >
        {copyFeedback ? (
          <span className="text-[10px] font-medium text-green-600">OK</span>
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 rounded-full"
        title="Define word"
        onClick={handleDefine}
      >
        <ExternalLink className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
