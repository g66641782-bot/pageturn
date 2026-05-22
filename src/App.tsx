import { useState, useEffect, useCallback } from 'react';
import { UploadScreen } from './components/UploadScreen';
import { Reader } from './components/Reader';
import { Toolbar } from './components/Toolbar';
import { Sidebar } from './components/Sidebar';
import { NotebookPanel } from './components/NotebookPanel';
import { SearchBar } from './components/SearchBar';
import { SelectionToolbar } from './components/SelectionToolbar';
import { StickyNotePopover } from './components/AnnotationLayer';
import { CommandPalette } from './components/CommandPalette';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';
import { ProgressBar } from './components/ProgressBar';
import { ReadingStats } from './components/ReadingStats';
import { ResumeToast } from './components/ResumeToast';
import { usePDF } from './hooks/usePDF';
import { useReadingProgress } from './hooks/useReadingProgress';
import { useNotebook } from './hooks/useNotebook';
import { useAnnotations, Annotation } from './hooks/useAnnotations';
import { useReadingTimer } from './hooks/useReadingTimer';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { exportNotebook } from './utils/exportNotebook';
import { extractTOC, extractTOCFromText, TOCItem } from './utils/tocExtractor';
import { getStorageItem, setStorageItem } from './utils/storage';

type ReadingMode = 'light' | 'sepia' | 'night' | 'focus';

interface SearchMatch {
  page: number;
  text: string;
  index: number;
}

interface Highlight {
  page: number;
  text: string;
  color: string;
  boundingRect?: { x: number; y: number; width: number; height: number };
}

export default function App() {
  const [view, setView] = useState<'upload' | 'reader'>('upload');
  const [mode, setMode] = useState<ReadingMode>(() => getStorageItem<ReadingMode>('reading_mode', 'light'));
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [viewMode, setViewMode] = useState<'single' | 'continuous'>('single');
  const [tocItems, setTocItems] = useState<TOCItem[]>([]);
  const [pageLabels, setPageLabels] = useState<string[] | null>(null);
  const [searchMatches, setSearchMatches] = useState<SearchMatch[]>([]);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(-1);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [selectedText, setSelectedText] = useState('');
  const [selectedPage, setSelectedPage] = useState(1);
  const [selectionVisible, setSelectionVisible] = useState(false);
  const [activeAnnotationId, setActiveAnnotationId] = useState<string | null>(null);
  const [resumePage, setResumePage] = useState<number | null>(null);
  const [showResumeToast, setShowResumeToast] = useState(false);

  const { document: pdfDoc, parsed, loading, progress, error, fileKey, fileName, loadPDF } = usePDF();
  const { currentPage, goToPage, bookmarks, toggleBookmark, isBookmarked } = useReadingProgress(fileKey, parsed?.numPages || 1);
  const { pages: notebookPages, savePage, deletePage, flashcards, saveFlashcard, deleteFlashcard } = useNotebook(fileKey);
  const { annotations, addAnnotation, updateAnnotation, deleteAnnotation } = useAnnotations(fileKey);
  const { totalTimeMs, sessionTimeMs } = useReadingTimer(view === 'reader' ? fileKey : null);

  // Derive from live annotations so re-opening a note always shows latest saved content
  const activeAnnotation = activeAnnotationId
    ? annotations.find(a => a.id === activeAnnotationId) ?? null
    : null;

  // Load highlights from localStorage
  useEffect(() => {
    if (!fileKey) return;
    setHighlights(getStorageItem<Highlight[]>(`highlights_${fileKey}`, []));
  }, [fileKey]);

  // Extract TOC + page labels when PDF is loaded
  useEffect(() => {
    if (!pdfDoc || !parsed) return;
    let cancelled = false;

    const setup = async () => {
      // 1. Fetch page labels first so the TOC parser can resolve book page numbers
      let labels: string[] | null = null;
      try { labels = await pdfDoc.getPageLabels(); } catch { /* ignore */ }
      if (cancelled) return;
      setPageLabels(labels);

      // 2. Extract TOC — prefer embedded outline, fall back to text scanning
      try {
        let items: TOCItem[] = [];
        if (parsed.outline && parsed.outline.length > 0) {
          items = await extractTOC(pdfDoc, parsed.outline);
        } else {
          items = await extractTOCFromText(pdfDoc, labels);
        }
        if (!cancelled) setTocItems(items);
      } catch {
        if (!cancelled) setTocItems([]);
      }
    };

    setup();
    return () => { cancelled = true; };
  }, [pdfDoc, parsed]);

  // Transition to reader view after PDF loads
  useEffect(() => {
    if (pdfDoc && parsed && !loading) {
      setView('reader');
      // Check for resume page
      if (fileKey) {
        const saved = getStorageItem<number>(`last_page_${fileKey}`, 1);
        if (saved > 1) {
          setResumePage(saved);
          setShowResumeToast(true);
        }
      }
    }
  }, [pdfDoc, parsed, loading, fileKey]);

  // Persist mode
  useEffect(() => {
    setStorageItem('reading_mode', mode);
    // Apply dark class for night mode
    if (mode === 'night') {
      window.document.documentElement.classList.add('dark');
    } else {
      window.document.documentElement.classList.remove('dark');
    }
    window.document.documentElement.setAttribute('data-mode', mode);
  }, [mode]);

  const handleModeChange = useCallback((newMode: string) => {
    if (newMode === mode && newMode === 'focus') {
      setMode('light');
    } else {
      setMode(newMode as ReadingMode);
    }
  }, [mode]);

  const handleZoomIn = useCallback(() => setZoom(z => Math.min(z + 0.1, 2)), []);
  const handleZoomOut = useCallback(() => setZoom(z => Math.max(z - 0.1, 0.5)), []);
  const handleResetZoom = useCallback(() => setZoom(1), []);

  const handleHighlight = useCallback(() => {
    if (!selectedText || !fileKey) return;
    const newHighlights = [...highlights, { page: selectedPage, text: selectedText, color: 'rgba(201,169,110,0.4)' }];
    setHighlights(newHighlights);
    setStorageItem(`highlights_${fileKey}`, newHighlights);
    setSelectionVisible(false);
  }, [selectedText, selectedPage, highlights, fileKey]);

  const handleAddToNotebook = useCallback(() => {
    if (!selectedText) return;
    const newPage = {
      id: crypto.randomUUID(),
      title: `From page ${selectedPage}`,
      content: `<p>${selectedText.replace(/\n/g, '</p><p>')}</p>`,
      sourcePage: selectedPage,
      createdAt: Date.now(),
    };
    savePage(newPage);
    setNotebookOpen(true);
    setSelectionVisible(false);
  }, [selectedText, selectedPage, savePage]);

  const handleNewNotebookPage = useCallback(() => {
    const newPage = {
      id: crypto.randomUUID(),
      title: '',
      content: '',
      createdAt: Date.now(),
    };
    savePage(newPage);
    setNotebookOpen(true);
  }, [savePage]);

  const handleDoubleClick = useCallback((page: number, xPercent: number, yPercent: number) => {
    const newAnn = addAnnotation({ page, xPercent, yPercent, content: '' });
    setActiveAnnotationId(newAnn.id);
  }, [addAnnotation]);

  const handleAnnotationClick = useCallback((annotation: Annotation) => {
    setActiveAnnotationId(annotation.id);
  }, []);

  const readingProgress = parsed ? Math.round((currentPage / parsed.numPages) * 100) : 0;

  // Keyboard shortcuts
  useKeyboardShortcuts({
    'ArrowRight': () => goToPage(currentPage + 1),
    ' ': () => goToPage(currentPage + 1),
    'ArrowLeft': () => goToPage(currentPage - 1),
    'F': () => setMode(m => m === 'focus' ? 'light' : 'focus'),
    'N': () => setMode(m => m === 'night' ? 'light' : 'night'),
    'B': () => view === 'reader' && toggleBookmark(currentPage),
    'Ctrl+F': () => { setSearchOpen(true); },
    'Ctrl+K': () => setCommandPaletteOpen(true),
    '[': () => setSidebarOpen(o => !o),
    ']': () => setNotebookOpen(o => !o),
    '+': handleZoomIn,
    '=': handleZoomIn,
    '-': handleZoomOut,
    '0': handleResetZoom,
    '?': () => setShortcutsOpen(o => !o),
    'Escape': () => {
      if (shortcutsOpen) { setShortcutsOpen(false); return; }
      if (commandPaletteOpen) { setCommandPaletteOpen(false); return; }
      if (activeAnnotationId) { setActiveAnnotationId(null); return; }
      if (searchOpen) { setSearchOpen(false); return; }
      if (selectionVisible) { setSelectionVisible(false); return; }
      if (mode === 'focus') { setMode('light'); }
    },
  });

  // Upload view
  if (view === 'upload') {
    return (
      <UploadScreen
        onFileSelect={loadPDF}
        loading={loading}
        progress={progress}
        error={error}
      />
    );
  }

  if (!pdfDoc || !parsed) return null;

  const isFocusMode = mode === 'focus';
  const title = parsed.metadata?.title || fileName || 'Untitled Document';
  const author = parsed.metadata?.author;

  return (
    <div className="h-screen flex flex-col overflow-hidden select-none font-sans" data-mode={mode}>
      {/* Gold progress bar at very top */}
      <ProgressBar progress={readingProgress} />

      {/* Toolbar */}
      {!isFocusMode && (
        <Toolbar
          title={title}
          currentPage={currentPage}
          numPages={parsed.numPages}
          zoom={zoom}
          isBookmarked={isBookmarked(currentPage)}
          pageLabels={pageLabels}
          onToggleSidebar={() => setSidebarOpen(o => !o)}
          onToggleNotebook={() => setNotebookOpen(o => !o)}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onResetZoom={handleResetZoom}
          onPageChange={goToPage}
          onToggleBookmark={() => toggleBookmark(currentPage)}
          onOpenSearch={() => setSearchOpen(s => !s)}
          onOpenStats={() => {}}
          mode={mode}
          onModeChange={handleModeChange}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          statsSlot={
            <ReadingStats
              totalTimeMs={totalTimeMs}
              sessionTimeMs={sessionTimeMs}
              pagesRead={currentPage}
            />
          }
        />
      )}

      {/* Search bar */}
      <SearchBar
        isOpen={searchOpen}
        document={pdfDoc}
        onClose={() => { setSearchOpen(false); setSearchMatches([]); setCurrentMatchIndex(-1); }}
        onMatchesChange={(m, ci) => { setSearchMatches(m); setCurrentMatchIndex(ci); }}
        onNavigateToPage={goToPage}
      />

      {/* Main content area */}
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        {/* Left sidebar */}
        {!isFocusMode && (
          <Sidebar
            isOpen={sidebarOpen}
            title={title}
            author={author}
            outline={tocItems}
            bookmarks={bookmarks}
            annotations={annotations}
            currentPage={currentPage}
            pageLabels={pageLabels}
            onNavigate={goToPage}
          />
        )}

        {/* PDF reading area */}
        <div className="flex-1 min-w-0 overflow-hidden flex flex-col relative">
          <Reader
            document={pdfDoc}
            currentPage={currentPage}
            zoom={zoom}
            viewMode={viewMode}
            mode={mode}
            highlights={highlights}
            annotations={annotations}
            searchMatches={searchMatches}
            currentMatchIndex={currentMatchIndex}
            pageLabels={pageLabels}
            onPageChange={goToPage}
            onDoubleClick={handleDoubleClick}
            onSelectionChange={(text, page) => {
              setSelectedText(text);
              setSelectedPage(page);
              setSelectionVisible(!!text);
            }}
            onAnnotationClick={handleAnnotationClick}
          />

          {/* Floating progress badge */}
          {!isFocusMode && (
            <div className="absolute bottom-4 right-4 bg-primary text-primary-foreground text-xs font-mono px-3 py-1 rounded-full shadow-md z-10 pointer-events-none">
              {readingProgress}% complete
            </div>
          )}

          {/* Focus mode exit button */}
          {isFocusMode && (
            <button
              className="absolute top-4 right-4 z-50 bg-card/80 backdrop-blur-sm border border-border text-muted-foreground hover:text-foreground text-xs px-3 py-1.5 rounded-full shadow transition-colors"
              onClick={() => setMode('light')}
            >
              Exit focus
            </button>
          )}
        </div>

        {/* Right notebook panel */}
        {!isFocusMode && (
          <NotebookPanel
            isOpen={notebookOpen}
            pages={notebookPages}
            flashcards={flashcards}
            onNewPage={handleNewNotebookPage}
            onSavePage={savePage}
            onDeletePage={deletePage}
            onSaveFlashcard={saveFlashcard}
            onDeleteFlashcard={deleteFlashcard}
          />
        )}
      </div>

      {/* Overlays & Modals */}
      <SelectionToolbar
        selectedText={selectedText}
        selectionPage={selectedPage}
        visible={selectionVisible}
        onHighlight={handleHighlight}
        onAddToNotebook={handleAddToNotebook}
        onClose={() => setSelectionVisible(false)}
      />

      <StickyNotePopover
        key={activeAnnotationId ?? 'none'}
        annotation={activeAnnotation}
        onSave={(id, patch) => updateAnnotation(id, patch)}
        onDelete={(id) => deleteAnnotation(id)}
        onClose={() => setActiveAnnotationId(null)}
      />

      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        tocItems={tocItems}
        onNavigate={goToPage}
        onNightMode={() => { setMode('night'); setCommandPaletteOpen(false); }}
        onFocusMode={() => { setMode('focus'); setCommandPaletteOpen(false); }}
        onExportNotes={() => {
          exportNotebook(notebookPages, flashcards);
          setCommandPaletteOpen(false);
        }}
        onNewNotebookPage={() => { handleNewNotebookPage(); setCommandPaletteOpen(false); }}
      />

      <KeyboardShortcutsModal
        isOpen={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      {/* Resume reading toast */}
      {showResumeToast && resumePage && (
        <ResumeToast
          page={resumePage}
          onResume={() => { goToPage(resumePage); setShowResumeToast(false); }}
          onDismiss={() => setShowResumeToast(false)}
        />
      )}

    </div>
  );
}
