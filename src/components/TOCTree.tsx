import { useState } from 'react';
import { ChevronRight, ChevronDown } from 'lucide-react';
import { TOCItem as TOCItemType } from '../utils/tocExtractor';

interface TOCTreeProps {
  items: TOCItemType[];
  currentPage: number;
  onItemClick: (page: number) => void;
}

export function TOCTree({ items, currentPage, onItemClick }: TOCTreeProps) {
  if (!items || items.length === 0) {
    return (
      <div className="p-4 text-sm text-muted-foreground italic text-center">
        No table of contents found
      </div>
    );
  }

  return (
    <div className="flex flex-col py-2">
      {items.map((item, idx) => (
        <TOCNode
          key={idx}
          item={item}
          depth={0}
          currentPage={currentPage}
          onItemClick={onItemClick}
        />
      ))}
    </div>
  );
}

function TOCNode({
  item,
  depth,
  currentPage,
  onItemClick,
}: {
  item: TOCItemType;
  depth: number;
  currentPage: number;
  onItemClick: (page: number) => void;
}) {
  const [expanded, setExpanded] = useState(depth === 0);
  const hasChildren = item.items && item.items.length > 0;
  const isActive = item.pageNumber === currentPage;

  return (
    <div className="flex flex-col" style={{ minWidth: 0 }}>
      <div
        className={`flex items-start py-1.5 pr-2 hover:bg-muted/50 cursor-pointer text-sm group rounded-sm ${
          isActive ? 'text-primary font-medium bg-primary/5' : 'text-foreground'
        }`}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        onClick={() => {
          if (item.pageNumber) onItemClick(item.pageNumber);
          if (hasChildren) setExpanded(!expanded);
        }}
      >
        {/* Expand/collapse chevron — fixed width, never shrinks */}
        <span className="w-4 h-4 mt-0.5 mr-1 flex items-center justify-center shrink-0">
          {hasChildren && (
            <span className="text-muted-foreground group-hover:text-foreground">
              {expanded ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronRight className="w-3 h-3" />
              )}
            </span>
          )}
        </span>

        {/* Title — grows, wraps, never overflows */}
        <span
          className="flex-1 font-serif leading-snug"
          style={{
            minWidth: 0,
            wordBreak: 'break-word',
            overflowWrap: 'break-word',
            whiteSpace: 'normal',
          }}
        >
          {item.title}
        </span>

        {/* Page number — fixed, never wraps */}
        {item.pageNumber && (
          <span
            className="text-xs text-muted-foreground ml-2 font-mono mt-0.5"
            style={{ flexShrink: 0, whiteSpace: 'nowrap' }}
          >
            {item.pageNumber}
          </span>
        )}
      </div>

      {hasChildren && expanded && (
        <div className="flex flex-col">
          {item.items.map((child, idx) => (
            <TOCNode
              key={idx}
              item={child}
              depth={depth + 1}
              currentPage={currentPage}
              onItemClick={onItemClick}
            />
          ))}
        </div>
      )}
    </div>
  );
}
