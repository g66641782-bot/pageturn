import { useState, useEffect, useRef, useCallback } from 'react';
import { Bold, Italic, Underline, List } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface NotebookPageProps {
  page: {
    id: string;
    title: string;
    content: string;
    sourcePage?: number;
    createdAt: number;
  };
  onSave: (page: any) => void;
}

export function NotebookPage({ page, onSave }: NotebookPageProps) {
  const [title, setTitle] = useState(page.title);
  const [savedIndicator, setSavedIndicator] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastSavedRef = useRef<number>(Date.now());
  const [savedAgo, setSavedAgo] = useState('just now');

  useEffect(() => {
    setTitle(page.title);
    if (editorRef.current) {
      editorRef.current.innerHTML = page.content || '';
    }
  }, [page.id]);

  useEffect(() => {
    const interval = setInterval(() => {
      const diff = Date.now() - lastSavedRef.current;
      if (diff < 60000) setSavedAgo('just now');
      else if (diff < 3600000) setSavedAgo(`${Math.floor(diff / 60000)} min ago`);
      else setSavedAgo(`${Math.floor(diff / 3600000)}h ago`);
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const triggerSave = useCallback(() => {
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      const content = editorRef.current?.innerHTML || '';
      onSave({ ...page, title, content, updatedAt: Date.now() });
      lastSavedRef.current = Date.now();
      setSavedAgo('just now');
      setSavedIndicator(true);
      setTimeout(() => setSavedIndicator(false), 2000);
    }, 2000);
  }, [page, title, onSave]);

  const execFormat = (command: string) => {
    editorRef.current?.focus();
    window.document.execCommand(command, false);
    triggerSave();
  };

  const insertBullet = () => {
    editorRef.current?.focus();
    window.document.execCommand('insertUnorderedList', false);
    triggerSave();
  };

  return (
    <div className="flex flex-col h-full">
      {/* Title */}
      <input
        type="text"
        value={title}
        onChange={(e) => { setTitle(e.target.value); triggerSave(); }}
        placeholder="Page title…"
        className="w-full text-base font-serif font-semibold bg-transparent border-none outline-none px-4 pt-4 pb-2 text-foreground placeholder:text-muted-foreground/50"
        data-testid="notebook-title"
      />

      {/* Metadata */}
      <div className="px-4 pb-2 flex items-center justify-between">
        <span className="text-[10px] text-muted-foreground font-sans">
          {page.sourcePage ? `From PDF page ${page.sourcePage} · ` : ''}saved {savedAgo}
        </span>
        <span
          className={`text-[10px] text-green-600 font-sans transition-opacity duration-500 ${savedIndicator ? 'opacity-100' : 'opacity-0'}`}
        >
          Saved
        </span>
      </div>

      {/* Mini formatting toolbar */}
      <div className="px-3 pb-1 flex items-center gap-0.5 border-b border-border">
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          title="Bold (Ctrl+B)"
          onMouseDown={(e) => { e.preventDefault(); execFormat('bold'); }}
        >
          <Bold className="h-3 w-3" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          title="Italic (Ctrl+I)"
          onMouseDown={(e) => { e.preventDefault(); execFormat('italic'); }}
        >
          <Italic className="h-3 w-3" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          title="Underline (Ctrl+U)"
          onMouseDown={(e) => { e.preventDefault(); execFormat('underline'); }}
        >
          <Underline className="h-3 w-3" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          title="Bullet list"
          onMouseDown={(e) => { e.preventDefault(); insertBullet(); }}
        >
          <List className="h-3 w-3" />
        </Button>
      </div>

      {/* Lined paper editor */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder="Start writing…"
        onInput={triggerSave}
        className="flex-1 overflow-y-auto px-4 py-2 text-sm font-serif outline-none text-foreground min-h-0"
        style={{
          backgroundColor: '#fffbf0',
          backgroundImage: 'repeating-linear-gradient(transparent, transparent 27px, #e8dfc8 27px, #e8dfc8 28px)',
          lineHeight: '28px',
          paddingTop: '8px',
        }}
        data-testid="notebook-editor"
      />
    </div>
  );
}
