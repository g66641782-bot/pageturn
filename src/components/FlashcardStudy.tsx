import { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Flashcard {
  id: string;
  question: string;
  answer: string;
}

interface FlashcardStudyProps {
  flashcards: Flashcard[];
  onExit: () => void;
}

export function FlashcardStudy({ flashcards, onExit }: FlashcardStudyProps) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  if (flashcards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 p-6">
        <p className="text-muted-foreground text-sm text-center">No flashcards yet. Add some from the Flashcards tab.</p>
        <Button variant="outline" size="sm" onClick={onExit}>Back</Button>
      </div>
    );
  }

  const card = flashcards[index];

  const goNext = () => {
    setFlipped(false);
    setTimeout(() => setIndex(i => Math.min(i + 1, flashcards.length - 1)), 150);
  };

  const goPrev = () => {
    setFlipped(false);
    setTimeout(() => setIndex(i => Math.max(i - 1, 0)), 150);
  };

  return (
    <div className="flex flex-col h-full items-center justify-center p-6 gap-6">
      {/* Progress */}
      <div className="text-xs text-muted-foreground font-mono">
        Card {index + 1} of {flashcards.length}
      </div>

      {/* Card flip */}
      <div
        className="w-full max-w-sm cursor-pointer select-none"
        style={{ perspective: '800px' }}
        onClick={() => setFlipped(f => !f)}
      >
        <div
          className="relative w-full transition-transform duration-500"
          style={{
            transformStyle: 'preserve-3d',
            transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
            height: '200px',
          }}
        >
          {/* Front */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center p-5 rounded-xl border border-border bg-card shadow-md backface-hidden"
            style={{ backfaceVisibility: 'hidden' }}
          >
            <span className="text-[10px] font-mono text-muted-foreground mb-3 uppercase tracking-wider">Question</span>
            <p className="text-base font-serif text-center text-foreground leading-relaxed">{card.question || 'No question'}</p>
            <span className="text-[10px] text-muted-foreground/50 mt-4">Click to reveal answer</span>
          </div>

          {/* Back */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center p-5 rounded-xl border border-primary/40 bg-primary/5 shadow-md"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          >
            <span className="text-[10px] font-mono text-muted-foreground mb-3 uppercase tracking-wider">Answer</span>
            <p className="text-base font-serif text-center text-foreground leading-relaxed">{card.answer || 'No answer'}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" className="h-8 w-8" onClick={goPrev} disabled={index === 0}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          title="Reset"
          onClick={() => { setIndex(0); setFlipped(false); }}
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </Button>
        <Button variant="outline" size="icon" className="h-8 w-8" onClick={goNext} disabled={index === flashcards.length - 1}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <Button variant="ghost" size="sm" className="text-xs text-muted-foreground" onClick={onExit}>
        Exit study mode
      </Button>
    </div>
  );
}
