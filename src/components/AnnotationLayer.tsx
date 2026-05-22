import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Trash2, Pen, Type, Eraser, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Annotation } from '../hooks/useAnnotations';

interface StickyNotePopoverProps {
  annotation: Annotation | null;
  onSave: (id: string, patch: Partial<Pick<Annotation, 'content' | 'drawing'>>) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

type Tab = 'write' | 'draw';

export function StickyNotePopover({ annotation, onSave, onDelete, onClose }: StickyNotePopoverProps) {
  const [tab, setTab] = useState<Tab>('write');
  const [content, setContent] = useState('');
  const [penSize, setPenSize] = useState(3);
  const [isEraser, setIsEraser] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const lastPos = useRef<{ x: number; y: number } | null>(null);
  const hasDrawing = useRef(false);

  // Sync local state whenever annotation changes (fixes "all notes same text" bug)
  useEffect(() => {
    if (!annotation) return;
    setContent(annotation.content || '');
    setTab('write');
    setIsEraser(false);
  }, [annotation?.id]);

  // Load saved drawing into canvas when switching to draw tab
  useEffect(() => {
    if (tab !== 'draw' || !canvasRef.current || !annotation) return;
    const ctx = canvasRef.current.getContext('2d')!;
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    hasDrawing.current = false;

    if (annotation.drawing) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0);
      img.src = annotation.drawing;
      hasDrawing.current = true;
    }
  }, [tab, annotation?.id]);

  const saveText = useCallback(() => {
    if (!annotation) return;
    onSave(annotation.id, { content });
  }, [annotation, content, onSave]);

  const saveDrawing = useCallback(() => {
    if (!annotation || !canvasRef.current) return;
    const dataUrl = hasDrawing.current ? canvasRef.current.toDataURL('image/png') : undefined;
    onSave(annotation.id, { drawing: dataUrl });
  }, [annotation, onSave]);

  // --- Drawing helpers ---
  const getPos = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if ('touches' in e) {
      const t = e.touches[0];
      return { x: (t.clientX - rect.left) * scaleX, y: (t.clientY - rect.top) * scaleY };
    }
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  };

  const startDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    isDrawing.current = true;
    lastPos.current = getPos(e);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!isDrawing.current || !canvasRef.current || !lastPos.current) return;
    const ctx = canvasRef.current.getContext('2d')!;
    const pos = getPos(e);

    ctx.beginPath();
    ctx.moveTo(lastPos.current.x, lastPos.current.y);
    ctx.lineTo(pos.x, pos.y);

    if (isEraser) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = penSize * 4;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = '#2c2018';
      ctx.lineWidth = penSize;
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.closePath();

    lastPos.current = pos;
    hasDrawing.current = true;
  };

  const endDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!isDrawing.current) return;
    isDrawing.current = false;
    lastPos.current = null;
    saveDrawing();
  };

  const clearCanvas = () => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d')!;
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    hasDrawing.current = false;
    if (annotation) onSave(annotation.id, { drawing: undefined });
  };

  if (!annotation) return null;

  const hasContent = content.trim().length > 0 || !!annotation.drawing;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="bg-[#fffbf0] border border-yellow-300/60 shadow-2xl rounded-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
        style={{ width: 320, maxHeight: 480, boxShadow: '0 12px 48px rgba(44,36,22,0.22)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-yellow-200/60 shrink-0">
          <div className="flex items-center gap-1">
            <span className="text-[11px] font-medium text-amber-800/60">Page {annotation.page}</span>
            {hasContent && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 ml-1" title="Has content" />
            )}
          </div>
          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-destructive/60 hover:text-destructive"
              title="Delete note"
              onClick={() => { onDelete(annotation.id); onClose(); }}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose}>
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>

        {/* Tab bar */}
        <div className="flex border-b border-yellow-200/60 shrink-0">
          <button
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors ${tab === 'write' ? 'text-amber-800 border-b-2 border-amber-600' : 'text-amber-800/50 hover:text-amber-800/80'}`}
            onClick={() => { saveText(); setTab('write'); }}
          >
            <Type className="h-3 w-3" />
            Write
          </button>
          <button
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors ${tab === 'draw' ? 'text-amber-800 border-b-2 border-amber-600' : 'text-amber-800/50 hover:text-amber-800/80'}`}
            onClick={() => { saveText(); setTab('draw'); }}
          >
            <Pen className="h-3 w-3" />
            Draw
          </button>
        </div>

        {/* Write tab */}
        {tab === 'write' && (
          <div className="flex flex-col flex-1 min-h-0">
            <textarea
              className="flex-1 min-h-[160px] resize-none text-sm bg-transparent border-none outline-none px-4 py-3 font-serif text-amber-900 placeholder:text-amber-800/30"
              style={{
                backgroundImage: 'repeating-linear-gradient(transparent, transparent 27px, #e8dfc8 27px, #e8dfc8 28px)',
                lineHeight: '28px',
                paddingTop: '12px',
              }}
              value={content}
              onChange={e => setContent(e.target.value)}
              onBlur={saveText}
              placeholder="Write your note here…"
              autoFocus
            />
            <div className="px-4 py-2.5 border-t border-yellow-200/50 flex justify-end shrink-0">
              <Button size="sm" className="h-7 px-4 text-xs bg-amber-600 hover:bg-amber-700 text-white" onClick={() => { saveText(); onClose(); }}>
                Done
              </Button>
            </div>
          </div>
        )}

        {/* Draw tab */}
        {tab === 'draw' && (
          <div className="flex flex-col flex-1 min-h-0">
            {/* Drawing toolbar */}
            <div className="flex items-center gap-2 px-3 py-2 border-b border-yellow-200/50 shrink-0">
              {/* Pen sizes */}
              <div className="flex items-center gap-1.5">
                {[2, 4, 7].map(sz => (
                  <button
                    key={sz}
                    className={`rounded-full bg-amber-900 transition-all ${penSize === sz && !isEraser ? 'ring-2 ring-amber-500 ring-offset-1' : 'opacity-40'}`}
                    style={{ width: sz * 2 + 4, height: sz * 2 + 4 }}
                    onClick={() => { setPenSize(sz); setIsEraser(false); }}
                    title={`Pen size ${sz}`}
                  />
                ))}
              </div>
              <div className="w-px h-4 bg-yellow-300 mx-1" />
              <Button
                variant="ghost"
                size="icon"
                className={`h-6 w-6 ${isEraser ? 'bg-amber-200 text-amber-800' : 'text-amber-800/50'}`}
                title="Eraser"
                onClick={() => setIsEraser(e => !e)}
              >
                <Eraser className="h-3 w-3" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-amber-800/50 hover:text-amber-800 ml-auto"
                title="Clear drawing"
                onClick={clearCanvas}
              >
                <RotateCcw className="h-3 w-3" />
              </Button>
            </div>

            {/* Canvas */}
            <div className="flex-1 flex items-stretch p-2 min-h-0">
              <canvas
                ref={canvasRef}
                width={560}
                height={360}
                className="w-full flex-1 rounded-lg border border-yellow-200 bg-white/80"
                style={{ cursor: isEraser ? 'cell' : 'crosshair', touchAction: 'none' }}
                onMouseDown={startDraw}
                onMouseMove={draw}
                onMouseUp={endDraw}
                onMouseLeave={endDraw}
                onTouchStart={startDraw}
                onTouchMove={draw}
                onTouchEnd={endDraw}
              />
            </div>

            <div className="px-4 py-2.5 border-t border-yellow-200/50 flex justify-end shrink-0">
              <Button size="sm" className="h-7 px-4 text-xs bg-amber-600 hover:bg-amber-700 text-white" onClick={() => { saveDrawing(); onClose(); }}>
                Done
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
