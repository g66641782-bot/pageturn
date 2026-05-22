import { useState } from 'react';
import { Plus, Download, X, GraduationCap, Plus as PlusIcon, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { NotebookPage } from './NotebookPage';
import { FlashcardStudy } from './FlashcardStudy';
import { exportNotebook } from '../utils/exportNotebook';

interface Page {
  id: string;
  title: string;
  content: string;
  sourcePage?: number;
  createdAt: number;
}

interface Flashcard {
  id: string;
  question: string;
  answer: string;
}

interface NotebookPanelProps {
  isOpen: boolean;
  pages: Page[];
  flashcards: Flashcard[];
  onNewPage: () => void;
  onSavePage: (page: Page) => void;
  onDeletePage: (id: string) => void;
  onSaveFlashcard: (card: Flashcard) => void;
  onDeleteFlashcard: (id: string) => void;
}

export function NotebookPanel({
  isOpen,
  pages,
  flashcards,
  onNewPage,
  onSavePage,
  onDeletePage,
  onSaveFlashcard,
  onDeleteFlashcard,
}: NotebookPanelProps) {
  const [activeTab, setActiveTab] = useState<string>('flashcards');
  const [studyMode, setStudyMode] = useState(false);

  const sortedPages = [...pages].sort((a, b) => a.createdAt - b.createdAt);

  const handleNewPage = () => {
    onNewPage();
    const newId = `page-${Date.now()}`;
    setActiveTab(newId);
  };

  // After new page is added, switch to it
  const latestPageId = sortedPages[sortedPages.length - 1]?.id;

  const activePage = sortedPages.find(p => p.id === activeTab);

  return (
    <div
      className={`bg-card border-l border-border flex flex-col transition-all duration-200 ease-in-out shrink-0 ${isOpen ? 'w-[320px] opacity-100' : 'w-0 opacity-0 overflow-hidden'}`}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
        <h2 className="font-serif font-semibold text-sm">My Notebook</h2>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            title="New page"
            onClick={handleNewPage}
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            title="Export as Markdown"
            onClick={() => exportNotebook(pages, flashcards)}
          >
            <Download className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto border-b border-border shrink-0 scrollbar-thin">
        {sortedPages.map((page) => (
          <div
            key={page.id}
            className={`flex items-center gap-1 px-3 py-2 text-xs whitespace-nowrap cursor-pointer border-b-2 transition-colors shrink-0 ${activeTab === page.id ? 'border-primary text-primary font-medium' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
            onClick={() => setActiveTab(page.id)}
          >
            <span className="max-w-[80px] truncate">{page.title || `Page ${sortedPages.indexOf(page) + 1}`}</span>
            <button
              className="ml-1 opacity-50 hover:opacity-100 hover:text-destructive transition-opacity"
              onClick={(e) => {
                e.stopPropagation();
                onDeletePage(page.id);
                if (activeTab === page.id) {
                  setActiveTab(sortedPages.find(p => p.id !== page.id)?.id || 'flashcards');
                }
              }}
              title="Delete page"
            >
              <X className="h-2.5 w-2.5" />
            </button>
          </div>
        ))}
        <div
          className={`flex items-center gap-1 px-3 py-2 text-xs whitespace-nowrap cursor-pointer border-b-2 transition-colors shrink-0 ${activeTab === 'flashcards' ? 'border-primary text-primary font-medium' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => { setActiveTab('flashcards'); setStudyMode(false); }}
        >
          Flashcards
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
        {activeTab !== 'flashcards' && activePage ? (
          <NotebookPage page={activePage} onSave={onSavePage} />
        ) : (
          studyMode ? (
            <FlashcardStudy flashcards={flashcards} onExit={() => setStudyMode(false)} />
          ) : (
            <FlashcardsView
              flashcards={flashcards}
              onStudy={() => setStudyMode(true)}
              onSave={onSaveFlashcard}
              onDelete={onDeleteFlashcard}
            />
          )
        )}
      </div>
    </div>
  );
}

function FlashcardsView({
  flashcards,
  onStudy,
  onSave,
  onDelete,
}: {
  flashcards: Flashcard[];
  onStudy: () => void;
  onSave: (card: Flashcard) => void;
  onDelete: (id: string) => void;
}) {
  const addCard = () => {
    onSave({ id: crypto.randomUUID(), question: '', answer: '' });
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-2 flex items-center justify-between border-b border-border shrink-0">
        <span className="text-xs text-muted-foreground">{flashcards.length} cards</span>
        <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={onStudy} disabled={flashcards.length === 0}>
          <GraduationCap className="h-3.5 w-3.5" />
          Study
        </Button>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-3 flex flex-col gap-3">
          {flashcards.map((card) => (
            <FlashcardEditor key={card.id} card={card} onSave={onSave} onDelete={onDelete} />
          ))}
          <Button
            variant="outline"
            size="sm"
            className="w-full gap-1 text-xs h-8"
            onClick={addCard}
          >
            <PlusIcon className="h-3.5 w-3.5" />
            Add Flashcard
          </Button>
        </div>
      </ScrollArea>
    </div>
  );
}

function FlashcardEditor({
  card,
  onSave,
  onDelete,
}: {
  card: Flashcard;
  onSave: (card: Flashcard) => void;
  onDelete: (id: string) => void;
}) {
  const [q, setQ] = useState(card.question);
  const [a, setA] = useState(card.answer);

  const save = () => onSave({ ...card, question: q, answer: a });

  return (
    <div className="border border-border rounded-lg p-3 flex flex-col gap-2 bg-background/50">
      <Input
        placeholder="Question"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onBlur={save}
        className="h-7 text-xs bg-transparent"
        data-testid={`flashcard-question-${card.id}`}
      />
      <Input
        placeholder="Answer"
        value={a}
        onChange={(e) => setA(e.target.value)}
        onBlur={save}
        className="h-7 text-xs bg-transparent"
        data-testid={`flashcard-answer-${card.id}`}
      />
      <button
        className="self-end text-muted-foreground/50 hover:text-destructive transition-colors"
        onClick={() => onDelete(card.id)}
        title="Delete flashcard"
      >
        <Trash2 className="h-3 w-3" />
      </button>
    </div>
  );
}
