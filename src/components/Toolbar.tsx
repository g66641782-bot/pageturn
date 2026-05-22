import { useState, useEffect } from "react";
import { Menu, Bookmark, BookOpen, Settings, ZoomIn, ZoomOut, Search as SearchIcon, NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { ReactNode } from "react";
import { getPageLabel, findPageByLabel, hasNonTrivialLabels } from "../utils/pageLabels";

interface ToolbarProps {
  title: string;
  currentPage: number;
  numPages: number;
  zoom: number;
  isBookmarked: boolean;
  pageLabels: string[] | null;
  onToggleSidebar: () => void;
  onToggleNotebook: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onPageChange: (page: number) => void;
  onToggleBookmark: () => void;
  onOpenSearch: () => void;
  onOpenStats: () => void;
  mode: string;
  onModeChange: (mode: string) => void;
  viewMode: 'single' | 'continuous';
  onViewModeChange: (mode: 'single' | 'continuous') => void;
  statsSlot?: ReactNode;
}

export function Toolbar({
  title, currentPage, numPages, zoom, isBookmarked, pageLabels,
  onToggleSidebar, onToggleNotebook,
  onZoomIn, onZoomOut, onResetZoom, onPageChange,
  onToggleBookmark, onOpenSearch,
  mode, onModeChange,
  viewMode, onViewModeChange,
  statsSlot,
}: ToolbarProps) {
  const currentLabel = getPageLabel(pageLabels, currentPage);
  const [inputValue, setInputValue] = useState(currentLabel);
  const nonTrivial = hasNonTrivialLabels(pageLabels);

  // Keep input in sync when page changes externally
  useEffect(() => {
    setInputValue(getPageLabel(pageLabels, currentPage));
  }, [currentPage, pageLabels]);

  const commitNavigation = (raw: string) => {
    const target = findPageByLabel(pageLabels, raw, numPages);
    if (target !== null) {
      onPageChange(target);
    } else {
      // Reset to current label if input was invalid
      setInputValue(getPageLabel(pageLabels, currentPage));
    }
  };

  return (
    <div className="h-12 border-b border-border bg-card flex items-center justify-between px-3 shrink-0 shadow-sm z-40 relative">
      {/* Left: hamburger + logo */}
      <div className="flex items-center gap-1.5 w-36 shrink-0">
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={onToggleSidebar} data-testid="sidebar-toggle">
          <Menu className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-1.5 text-primary">
          <BookOpen className="h-4 w-4" />
          <span className="font-serif font-semibold text-sm hidden sm:inline-block">PageTurn</span>
        </div>
      </div>

      {/* Center: book title */}
      <div className="flex-1 flex justify-center">
        <span className="text-sm font-medium truncate max-w-xs font-serif text-foreground/80">{title || "Untitled Document"}</span>
      </div>

      {/* Right: controls */}
      <div className="flex items-center gap-0.5 w-auto shrink-0 justify-end">
        {/* Zoom */}
        <div className="flex items-center bg-muted/50 rounded-md p-0.5 mr-1">
          <Button variant="ghost" size="icon" className="h-7 w-7 rounded-sm" onClick={onZoomOut} data-testid="zoom-out">
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" className="h-7 px-2 text-xs rounded-sm font-mono min-w-[44px]" onClick={onResetZoom} data-testid="zoom-reset">
            {Math.round(zoom * 100)}%
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7 rounded-sm" onClick={onZoomIn} data-testid="zoom-in">
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
        </div>

        {/* Page input — shows real page label, accepts label or PDF index */}
        <div
          className="flex items-center gap-0.5 mr-1 font-mono bg-muted/50 px-2 py-1 rounded-md"
          title={nonTrivial ? `PDF page ${currentPage} · book page "${currentLabel}"` : undefined}
        >
          <span className="text-muted-foreground text-xs hidden sm:inline">p.</span>
          <input
            type="text"
            className="bg-transparent border-none focus:outline-none focus:ring-0 p-0 text-xs h-5 text-center"
            style={{ width: `${Math.max(inputValue.length, 2) + 1}ch` }}
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            onBlur={e => commitNavigation(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') commitNavigation((e.target as HTMLInputElement).value);
              if (e.key === 'Escape') setInputValue(getPageLabel(pageLabels, currentPage));
            }}
            onFocus={e => e.target.select()}
            data-testid="page-input"
            title="Type a page label (e.g. iv, 12) and press Enter"
          />
          <span className="text-muted-foreground text-xs">/</span>
          {/* Show total as last label if non-trivial, otherwise raw count */}
          <span className="text-muted-foreground text-xs">
            {nonTrivial ? getPageLabel(pageLabels, numPages) : numPages}
          </span>
        </div>

        {/* View mode toggle */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 hidden sm:flex"
          title={viewMode === 'single' ? 'Switch to continuous scroll' : 'Switch to single page'}
          onClick={() => onViewModeChange(viewMode === 'single' ? 'continuous' : 'single')}
          data-testid="view-mode-toggle"
        >
          <span className="text-xs font-mono">{viewMode === 'single' ? '≡' : '□'}</span>
        </Button>

        {/* Mode dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8" data-testid="mode-dropdown">
              <Settings className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36">
            <DropdownMenuItem onClick={() => onModeChange('light')} className={mode === 'light' ? 'text-primary font-medium' : ''}>Light</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onModeChange('sepia')} className={mode === 'sepia' ? 'text-primary font-medium' : ''}>Sepia</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onModeChange('night')} className={mode === 'night' ? 'text-primary font-medium' : ''}>Night (N)</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onModeChange('focus')} className={mode === 'focus' ? 'text-primary font-medium' : ''}>Focus (F)</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Search */}
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onOpenSearch} data-testid="search-button">
          <SearchIcon className="h-4 w-4" />
        </Button>

        {/* Bookmark */}
        <Button
          variant="ghost"
          size="icon"
          className={`h-8 w-8 ${isBookmarked ? 'text-primary' : ''}`}
          onClick={onToggleBookmark}
          data-testid="bookmark-button"
          title="Bookmark (B)"
        >
          <Bookmark className="h-4 w-4" fill={isBookmarked ? "currentColor" : "none"} />
        </Button>

        {/* Reading stats slot */}
        {statsSlot}

        {/* Notebook toggle */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 ml-0.5"
          onClick={onToggleNotebook}
          data-testid="notebook-toggle"
          title="Notebook (])"
        >
          <NotebookPen className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
