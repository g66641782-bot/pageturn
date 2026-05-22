import { useState } from 'react';
import { TOCTree } from './TOCTree';
import { TOCItem } from '../utils/tocExtractor';
import { ScrollArea } from '@/components/ui/scroll-area';
import { getPageLabel } from '../utils/pageLabels';

interface SidebarProps {
  isOpen: boolean;
  title?: string;
  author?: string;
  outline: TOCItem[];
  bookmarks: any[];
  annotations: any[];
  currentPage: number;
  pageLabels: string[] | null;
  onNavigate: (page: number) => void;
}

export function Sidebar({
  isOpen,
  title,
  author,
  outline,
  bookmarks,
  annotations,
  currentPage,
  pageLabels,
  onNavigate,
}: SidebarProps) {
  const [activeTab, setActiveTab] = useState<'contents' | 'bookmarks' | 'notes'>('contents');

  const label = (page: number) => {
    const l = getPageLabel(pageLabels, page);
    return l !== String(page) ? `${l} (pdf ${page})` : `p. ${l}`;
  };

  return (
    <div
      style={{
        width: isOpen ? '280px' : '0px',
        minWidth: isOpen ? '280px' : '0px',
        maxWidth: '280px',
        overflow: 'hidden',
        transition: 'width 200ms ease, min-width 200ms ease, opacity 200ms ease',
        opacity: isOpen ? 1 : 0,
        flexShrink: 0,
      }}
      className="bg-sidebar text-sidebar-foreground border-r border-border flex flex-col"
    >
      {/* Fixed-width inner wrapper — content never stretches the sidebar */}
      <div style={{ width: '280px', minWidth: '280px', overflow: 'hidden' }} className="flex flex-col h-full">
        <div className="p-4 border-b border-sidebar-border shrink-0" style={{ overflow: 'hidden' }}>
          <h2
            className="font-serif font-semibold text-base leading-tight mb-1"
            style={{
              wordBreak: 'break-word',
              overflowWrap: 'break-word',
              whiteSpace: 'normal',
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {title || 'Unknown Title'}
          </h2>
          {author && (
            <p
              className="text-xs text-sidebar-foreground/70 font-sans"
              style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
            >
              {author}
            </p>
          )}
        </div>

        <div className="flex border-b border-sidebar-border shrink-0">
          <TabButton active={activeTab === 'contents'} onClick={() => setActiveTab('contents')}>
            Contents
          </TabButton>
          <TabButton active={activeTab === 'bookmarks'} onClick={() => setActiveTab('bookmarks')}>
            Bookmarks
          </TabButton>
          <TabButton active={activeTab === 'notes'} onClick={() => setActiveTab('notes')}>
            Notes
          </TabButton>
        </div>

        <ScrollArea className="flex-1" style={{ overflow: 'hidden' }}>
          <div className="p-2" style={{ overflow: 'hidden' }}>
            {activeTab === 'contents' && (
              <TOCTree items={outline} currentPage={currentPage} onItemClick={onNavigate} />
            )}

            {activeTab === 'bookmarks' && (
              <div className="flex flex-col gap-1 py-2">
                {bookmarks.length === 0 ? (
                  <div className="text-sm text-center text-sidebar-foreground/50 italic p-4">
                    No bookmarks yet. Press B to bookmark a page.
                  </div>
                ) : (
                  bookmarks
                    .sort((a, b) => a.page - b.page)
                    .map((b) => (
                      <div
                        key={b.page}
                        className="p-2 hover:bg-sidebar-accent/50 rounded-md cursor-pointer flex flex-col gap-0.5"
                        onClick={() => onNavigate(b.page)}
                        style={{ overflow: 'hidden' }}
                      >
                        <span className="font-medium text-sm">{label(b.page)}</span>
                        {b.text && (
                          <p
                            className="text-xs text-sidebar-foreground/70"
                            style={{
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                              wordBreak: 'break-word',
                            }}
                          >
                            {b.text}
                          </p>
                        )}
                      </div>
                    ))
                )}
              </div>
            )}

            {activeTab === 'notes' && (
              <div className="flex flex-col gap-1 py-2">
                {annotations.length === 0 ? (
                  <div className="text-sm text-center text-sidebar-foreground/50 italic p-4">
                    No notes yet. Double-click a page to add one.
                  </div>
                ) : (
                  annotations
                    .sort((a: any, b: any) => a.page - b.page)
                    .map((note: any) => (
                      <div
                        key={note.id}
                        className="p-2 hover:bg-sidebar-accent/50 rounded-md cursor-pointer flex flex-col gap-0.5"
                        onClick={() => onNavigate(note.page)}
                        style={{ overflow: 'hidden' }}
                      >
                        <span className="font-medium text-sm">{label(note.page)}</span>
                        {note.content ? (
                          <p
                            className="text-xs text-sidebar-foreground/70 italic"
                            style={{
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                              wordBreak: 'break-word',
                            }}
                          >
                            "{note.content}"
                          </p>
                        ) : (
                          <p className="text-xs text-sidebar-foreground/40 italic">Empty note</p>
                        )}
                      </div>
                    ))
                )}
              </div>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      className={`flex-1 py-2 text-xs font-medium border-b-2 transition-colors ${
        active
          ? 'border-primary text-primary'
          : 'border-transparent text-sidebar-foreground/70 hover:text-sidebar-foreground'
      }`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
