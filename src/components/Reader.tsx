import { useEffect, useRef, useCallback } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Annotation } from '../hooks/useAnnotations';
import { getPageLabel } from '../utils/pageLabels';

interface Highlight {
  page: number;
  text: string;
  color: string;
  boundingRect?: { x: number; y: number; width: number; height: number };
}

interface SearchMatch {
  page: number;
  text: string;
  index: number;
}

interface ReaderProps {
  document: PDFDocumentProxy;
  currentPage: number;
  zoom: number;
  viewMode: 'single' | 'continuous';
  mode: string;
  highlights: Highlight[];
  annotations: Annotation[];
  searchMatches: SearchMatch[];
  currentMatchIndex: number;
  pageLabels: string[] | null;
  onPageChange: (page: number) => void;
  onDoubleClick: (page: number, xPercent: number, yPercent: number) => void;
  onSelectionChange: (text: string, page: number) => void;
  onAnnotationClick: (annotation: Annotation) => void;
}

export function Reader({
  document,
  currentPage,
  zoom,
  viewMode,
  mode,
  highlights,
  annotations,
  searchMatches,
  currentMatchIndex,
  pageLabels,
  onPageChange,
  onDoubleClick,
  onSelectionChange,
  onAnnotationClick,
}: ReaderProps) {
  const numPages = document.numPages;
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasContainerRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const renderedParamsRef = useRef<Map<number, string>>(new Map());
  const cancelTokens = useRef<Map<number, { cancelled: boolean }>>(new Map());
  const scrollDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const arrowsRef = useRef<HTMLDivElement>(null);

  const paramKey = useCallback(
    (page: number) =>
      `${page}:${zoom.toFixed(2)}:${mode}:${highlights.filter(h => h.page === page).length}:${searchMatches
        .filter(m => m.page === page)
        .map(m => m.index)
        .join(',')}:${currentMatchIndex}`,
    [zoom, mode, highlights, searchMatches, currentMatchIndex],
  );

  const renderPage = useCallback(
    async (pageNum: number) => {
      const canvasContainer = canvasContainerRefs.current.get(pageNum);
      if (!canvasContainer) return;

      const key = paramKey(pageNum);
      if (renderedParamsRef.current.get(pageNum) === key) return;

      const prev = cancelTokens.current.get(pageNum);
      if (prev) prev.cancelled = true;
      const token = { cancelled: false };
      cancelTokens.current.set(pageNum, token);

      try {
        const page = await document.getPage(pageNum);
        if (token.cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const containerWidth = canvasContainer.parentElement?.clientWidth || 700;
        const scaleToFit = containerWidth / baseViewport.width;
        const scale = scaleToFit * zoom;
        const viewport = page.getViewport({ scale });

        canvasContainer.innerHTML = '';

        const canvas = window.document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.cssText = 'display:block;border-radius:2px;';
        if (mode === 'night') {
          canvas.style.filter = 'invert(0.88) hue-rotate(180deg)';
        }

        const ctx = canvas.getContext('2d')!;

        const textLayerDiv = window.document.createElement('div');
        textLayerDiv.style.cssText = `
          position:absolute;top:0;left:0;
          width:${viewport.width}px;height:${viewport.height}px;
          overflow:hidden;pointer-events:none;user-select:text;
        `;

        const hlLayer = window.document.createElement('div');
        hlLayer.style.cssText =
          'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;';

        canvasContainer.style.position = 'relative';
        canvasContainer.style.display = 'inline-block';
        canvasContainer.style.lineHeight = '0';
        canvasContainer.appendChild(canvas);
        canvasContainer.appendChild(textLayerDiv);
        canvasContainer.appendChild(hlLayer);

        const renderTask = page.render({ canvasContext: ctx, viewport, canvas });
        await renderTask.promise;
        if (token.cancelled) return;

        const textContent = await page.getTextContent();
        if (token.cancelled) return;

        for (const item of textContent.items as any[]) {
          if (!item.str?.trim()) continue;
          const [, , , d, e, f] = multiplyMatrix(viewport.transform, item.transform);
          const span = window.document.createElement('span');
          span.textContent = item.str + (item.hasEOL ? '\n' : '');
          span.style.cssText = `
            position:absolute;
            left:${e}px;top:${f - item.height * Math.abs(d)}px;
            font-size:${Math.abs(d) * 0.99}px;
            white-space:pre;color:transparent;
            pointer-events:all;cursor:text;user-select:text;
          `;
          textLayerDiv.appendChild(span);
        }

        for (const hl of highlights.filter(h => h.page === pageNum)) {
          if (hl.boundingRect) {
            const div = window.document.createElement('div');
            div.style.cssText = `
              position:absolute;
              left:${hl.boundingRect.x * scale}px;top:${hl.boundingRect.y * scale}px;
              width:${hl.boundingRect.width * scale}px;height:${hl.boundingRect.height * scale}px;
              background:rgba(201,169,110,0.35);pointer-events:none;border-radius:2px;
            `;
            hlLayer.appendChild(div);
          }
        }

        const pageMatches = searchMatches.filter(m => m.page === pageNum);
        if (pageMatches.length > 0) {
          const spans = Array.from(textLayerDiv.querySelectorAll('span'));
          let fullText = '';
          const spanRanges: { start: number; end: number; el: HTMLElement }[] = [];
          for (const span of spans) {
            const t = span.textContent || '';
            spanRanges.push({
              start: fullText.length,
              end: fullText.length + t.length,
              el: span as HTMLElement,
            });
            fullText += t;
          }
          const lower = fullText.toLowerCase();
          for (const match of pageMatches) {
            const isCurrent = searchMatches.indexOf(match) === currentMatchIndex;
            const pos = lower.indexOf(match.text.toLowerCase());
            if (pos >= 0) {
              for (const sr of spanRanges) {
                if (sr.start <= pos && sr.end > pos) {
                  sr.el.style.backgroundColor = isCurrent
                    ? 'rgba(255,160,0,0.7)'
                    : 'rgba(255,220,0,0.5)';
                  sr.el.style.borderRadius = '2px';
                }
              }
            }
          }
        }

        renderedParamsRef.current.set(pageNum, key);
      } catch {
        // Render failed or cancelled
      }
    },
    [document, zoom, mode, highlights, searchMatches, currentMatchIndex, paramKey],
  );

  useEffect(() => {
    if (viewMode === 'single') {
      renderPage(currentPage);
    } else {
      for (let i = 1; i <= numPages; i++) {
        renderPage(i);
      }
    }
  }, [renderPage, viewMode, currentPage, numPages]);

  useEffect(() => {
    if (viewMode !== 'single') return;
    const el = window.document.getElementById(`pt-page-${currentPage}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [currentPage, viewMode]);

  useEffect(() => {
    if (viewMode !== 'continuous' || !containerRef.current) return;
    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          const pageNum = parseInt((entry.target as HTMLElement).dataset.page || '0');
          if (entry.isIntersecting && entry.intersectionRatio > 0.5) {
            onPageChange(pageNum);
          }
        }
      },
      { threshold: [0, 0.5], root: containerRef.current },
    );
    const wrappers = containerRef.current.querySelectorAll('[data-page]');
    wrappers.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [viewMode, numPages, onPageChange]);

  // Mouse wheel navigation (single page mode only)
  useEffect(() => {
    if (viewMode !== 'single') return;
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (scrollDebounceRef.current) return;
      scrollDebounceRef.current = setTimeout(() => {
        scrollDebounceRef.current = null;
      }, 150);
      if (e.deltaY > 0) {
        onPageChange(Math.min(currentPage + 1, numPages));
      } else {
        onPageChange(Math.max(currentPage - 1, 1));
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, [viewMode, currentPage, numPages, onPageChange]);

  // Touch swipe navigation
  useEffect(() => {
    if (viewMode !== 'single') return;
    const container = containerRef.current;
    if (!container) return;

    let touchStartX = 0;
    const handleTouchStart = (e: TouchEvent) => {
      touchStartX = e.touches[0].clientX;
    };
    const handleTouchEnd = (e: TouchEvent) => {
      const diff = touchStartX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 50) {
        if (diff > 0) onPageChange(Math.min(currentPage + 1, numPages));
        else onPageChange(Math.max(currentPage - 1, 1));
      }
    };

    container.addEventListener('touchstart', handleTouchStart);
    container.addEventListener('touchend', handleTouchEnd);
    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchend', handleTouchEnd);
    };
  }, [viewMode, currentPage, numPages, onPageChange]);

  // Hover arrows show/hide
  const showArrows = useCallback(() => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    if (arrowsRef.current) arrowsRef.current.style.opacity = '1';
    hoverTimerRef.current = setTimeout(() => {
      if (arrowsRef.current) arrowsRef.current.style.opacity = '0';
    }, 2000);
  }, []);

  const handleMouseUp = useCallback(
    (e: React.MouseEvent, page: number) => {
      const sel = window.getSelection();
      const text = sel?.toString().trim() || '';
      onSelectionChange(text, page);
    },
    [onSelectionChange],
  );

  const handleDoubleClickPage = useCallback(
    (e: React.MouseEvent, page: number) => {
      const wrapper = e.currentTarget as HTMLElement;
      const rect = wrapper.getBoundingClientRect();
      onDoubleClick(
        page,
        ((e.clientX - rect.left) / rect.width) * 100,
        ((e.clientY - rect.top) / rect.height) * 100,
      );
    },
    [onDoubleClick],
  );

  const pages =
    viewMode === 'single'
      ? [currentPage]
      : Array.from({ length: numPages }, (_, i) => i + 1);

  const canPrev = currentPage > 1;
  const canNext = currentPage < numPages;

  return (
    <div className="flex-1 overflow-hidden flex flex-col relative" onMouseMove={showArrows}>
      {/* Floating side arrows — fade in on hover, fade out after 2s */}
      {viewMode === 'single' && (
        <div
          ref={arrowsRef}
          style={{ opacity: 0, transition: 'opacity 200ms ease', pointerEvents: 'none' }}
          className="absolute inset-0 z-20 flex items-center justify-between px-2"
        >
          <button
            style={{ pointerEvents: 'all' }}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
              canPrev
                ? 'bg-black/20 hover:bg-black/35 text-white cursor-pointer'
                : 'opacity-30 cursor-not-allowed bg-black/10 text-white'
            }`}
            onClick={() => canPrev && onPageChange(currentPage - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            style={{ pointerEvents: 'all' }}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
              canNext
                ? 'bg-black/20 hover:bg-black/35 text-white cursor-pointer'
                : 'opacity-30 cursor-not-allowed bg-black/10 text-white'
            }`}
            onClick={() => canNext && onPageChange(currentPage + 1)}
            aria-label="Next page"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      )}

      {/* Scrollable page area */}
      <div
        ref={containerRef}
        className="flex-1 overflow-auto flex flex-col items-center py-8 px-4"
      >
        {pages.map(pageNum => {
          const pageAnnotations = annotations.filter(a => a.page === pageNum);
          return (
            <div
              key={pageNum}
              id={`pt-page-${pageNum}`}
              data-page={pageNum}
              className="relative mb-4 w-full max-w-[860px]"
              style={{
                boxShadow: '0 8px 40px rgba(0,0,0,0.18)',
                borderRadius: '2px',
                background: '#fffef8',
                minHeight: '200px',
              }}
              onMouseUp={e => handleMouseUp(e, pageNum)}
              onDoubleClick={e => handleDoubleClickPage(e, pageNum)}
            >
              <div
                ref={el => {
                  if (el) {
                    canvasContainerRefs.current.set(pageNum, el);
                    renderedParamsRef.current.delete(pageNum);
                  } else {
                    canvasContainerRefs.current.delete(pageNum);
                    renderedParamsRef.current.delete(pageNum);
                  }
                }}
              />

              {pageAnnotations.map(ann => (
                <button
                  key={ann.id}
                  className="absolute z-20 w-6 h-6 transition-transform hover:scale-125 focus:outline-none"
                  style={{
                    left: `calc(${ann.xPercent}% - 12px)`,
                    top: `calc(${ann.yPercent}% - 12px)`,
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                  }}
                  title={ann.content || 'Click to edit note'}
                  onClick={e => {
                    e.stopPropagation();
                    onAnnotationClick(ann);
                  }}
                >
                  <StickyNoteIcon />
                </button>
              ))}

              {viewMode === 'single' &&
                (() => {
                  const label = getPageLabel(pageLabels, pageNum);
                  const showBoth = label !== String(pageNum);
                  return (
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 text-xs text-muted-foreground font-mono bg-background/70 px-2 py-0.5 rounded-full pointer-events-none select-none">
                      {showBoth ? `${label} · pdf ${pageNum}` : pageNum}
                    </div>
                  );
                })()}
            </div>
          );
        })}

        {/* Bottom navigation arrows — always visible in single page mode */}
        {viewMode === 'single' && (
          <div className="flex items-center gap-4 mt-6 mb-4">
            <button
              className={`flex items-center gap-2 px-5 py-2 rounded-full text-sm font-medium transition-all ${
                canPrev
                  ? 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-md cursor-pointer'
                  : 'bg-muted text-muted-foreground cursor-not-allowed opacity-50'
              }`}
              onClick={() => canPrev && onPageChange(currentPage - 1)}
              disabled={!canPrev}
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>

            <span className="text-sm text-muted-foreground font-mono px-3">
              {currentPage} / {numPages}
            </span>

            <button
              className={`flex items-center gap-2 px-5 py-2 rounded-full text-sm font-medium transition-all ${
                canNext
                  ? 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-md cursor-pointer'
                  : 'bg-muted text-muted-foreground cursor-not-allowed opacity-50'
              }`}
              onClick={() => canNext && onPageChange(currentPage + 1)}
              disabled={!canNext}
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function StickyNoteIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="#f5c842" stroke="#b8960a" strokeWidth="1.5">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="7" y1="8" x2="17" y2="8" />
      <line x1="7" y1="12" x2="17" y2="12" />
      <line x1="7" y1="16" x2="13" y2="16" />
    </svg>
  );
}

function multiplyMatrix(m1: number[], m2: number[]): number[] {
  const [a1, b1, c1, d1, e1, f1] = m1;
  const [a2, b2, c2, d2, e2, f2] = m2;
  return [
    a1 * a2 + c1 * b2,
    b1 * a2 + d1 * b2,
    a1 * c2 + c1 * d2,
    b1 * c2 + d1 * d2,
    a1 * e2 + c1 * f2 + e1,
    b1 * e2 + d1 * f2 + f1,
  ];
}
