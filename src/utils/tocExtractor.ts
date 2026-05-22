import type { PDFDocumentProxy } from "pdfjs-dist";
import { findPageByLabel } from "./pageLabels";

export interface TOCItem {
  title: string;
  dest?: any;
  items: TOCItem[];
  pageNumber?: number;
}

// ─── Embedded-outline extractor ───────────────────────────────────────────────

export async function extractTOC(document: PDFDocumentProxy, outline: any[]): Promise<TOCItem[]> {
  if (!outline || outline.length === 0) return [];

  const resolveDest = async (dest: any) => {
    if (typeof dest === 'string') {
      try { return await document.getDestination(dest); } catch { return dest; }
    }
    return dest;
  };

  const processOutline = async (items: any[]): Promise<TOCItem[]> => {
    const processed: TOCItem[] = [];
    for (const item of items) {
      const destInfo = await resolveDest(item.dest);
      let pageNumber: number | undefined;
      if (destInfo?.[0]) {
        try {
          const pageIndex = await document.getPageIndex(destInfo[0]);
          pageNumber = pageIndex + 1;
        } catch { /* ignore */ }
      }
      processed.push({
        title: item.title,
        dest: destInfo,
        pageNumber,
        items: await processOutline(item.items || []),
      });
    }
    return processed;
  };

  return processOutline(outline);
}

// ─── Text-based TOC parser (fallback when no embedded outline) ────────────────

/** Regex: a line that ends with a page number, optionally preceded by dot leaders / spaces */
const TOC_ENTRY_RE = /^(.{2,}?)[.\s\u00B7\u2022\u2013\u2014\-]{0,50}(\d{1,4})\s*$/;

/** Keywords in a header that suggest a TOC page */
const TOC_HEADING_RE = /\b(contents?|table of contents?|índice)\b/i;

interface TextLine {
  text: string;
  x: number; // leftmost x of items on this line
  y: number; // bucketed y (descending = top of page first in PDF space)
}

function groupTextIntoLines(items: any[]): TextLine[] {
  const lineMap = new Map<number, { str: string; x: number }[]>();

  for (const item of items) {
    if (!('str' in item) || !item.str.trim()) continue;
    // PDF Y increases from bottom; bucket by ~4 units to merge fragments on same baseline
    const yBucket = Math.round(item.transform[5] / 4) * 4;
    if (!lineMap.has(yBucket)) lineMap.set(yBucket, []);
    lineMap.get(yBucket)!.push({ str: item.str, x: item.transform[4] });
  }

  return Array.from(lineMap.entries())
    .sort((a, b) => b[0] - a[0]) // high Y = top of page
    .map(([y, parts]) => {
      const sorted = parts.slice().sort((a, b) => a.x - b.x);
      return {
        y,
        x: sorted[0].x,
        text: sorted.map(p => p.str).join('').trim(),
      };
    })
    .filter(l => l.text.length > 0);
}

function parseTOCLines(
  lines: TextLine[],
  pageLabels: string[] | null,
  numPages: number,
): TOCItem[] {
  const tocLines = lines.filter(l => TOC_ENTRY_RE.test(l.text));
  if (tocLines.length === 0) return [];

  // Determine indentation levels from x positions
  const xs = tocLines.map(l => l.x);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const xRange = maxX - minX || 1;
  const depthOf = (x: number) => Math.round(((x - minX) / xRange) * 4);

  const items: TOCItem[] = [];

  for (const line of tocLines) {
    const m = TOC_ENTRY_RE.exec(line.text);
    if (!m) continue;

    const rawTitle = m[1].trim().replace(/[.\s\-–—]+$/, '').trim();
    const rawPage = m[2];
    if (!rawTitle || rawTitle.length < 2) continue;

    // Resolve book page number → PDF page index using page labels
    const pageNumber = findPageByLabel(pageLabels, rawPage, numPages) ?? undefined;

    const depth = depthOf(line.x);
    const item: TOCItem = { title: rawTitle, pageNumber, items: [] };

    if (depth === 0 || items.length === 0) {
      items.push(item);
    } else {
      // Nest under last top-level item
      const parent = items[items.length - 1];
      parent.items.push(item);
    }
  }

  return items;
}

/**
 * Scans the first N pages of a PDF for a visual Table of Contents and parses it.
 * Used as a fallback when the PDF has no embedded outline.
 */
export async function extractTOCFromText(
  pdfDoc: PDFDocumentProxy,
  pageLabels: string[] | null,
): Promise<TOCItem[]> {
  const numPages = pdfDoc.numPages;
  const scanLimit = Math.min(30, numPages);

  for (let pageNum = 1; pageNum <= scanLimit; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const textContent = await page.getTextContent();
    const lines = groupTextIntoLines(textContent.items);

    // Require either a "Contents" heading OR many entry-like lines
    const entryCount = lines.filter(l => TOC_ENTRY_RE.test(l.text)).length;
    const hasHeading = lines.some(l => TOC_HEADING_RE.test(l.text));

    if (entryCount >= 4 || (hasHeading && entryCount >= 2)) {
      const items = parseTOCLines(lines, pageLabels, numPages);
      if (items.length === 0) continue;

      // Check if TOC continues on the next page
      if (pageNum + 1 <= numPages) {
        const nextPage = await pdfDoc.getPage(pageNum + 1);
        const nextContent = await nextPage.getTextContent();
        const nextLines = groupTextIntoLines(nextContent.items);
        const nextEntryCount = nextLines.filter(l => TOC_ENTRY_RE.test(l.text)).length;
        if (nextEntryCount >= 4) {
          const nextItems = parseTOCLines(nextLines, pageLabels, numPages);
          return [...items, ...nextItems];
        }
      }

      return items;
    }
  }

  return [];
}
