/**
 * Returns the display label for a 1-based PDF page index.
 * Falls back to the raw page number if no labels exist.
 */
export function getPageLabel(labels: string[] | null, pageNum: number): string {
  if (!labels || labels.length === 0) return String(pageNum);
  return labels[pageNum - 1] ?? String(pageNum);
}

/**
 * Finds the 1-based PDF page index for a typed label or number.
 * Tries exact match → case-insensitive match → numeric fallback.
 * Returns null if nothing matches.
 */
export function findPageByLabel(
  labels: string[] | null,
  query: string,
  numPages: number,
): number | null {
  const q = query.trim();
  if (!q) return null;

  if (labels && labels.length > 0) {
    // Exact match (e.g. "iii" → page 3)
    const exact = labels.findIndex(l => l === q);
    if (exact >= 0) return exact + 1;

    // Case-insensitive (e.g. "III" → page 3)
    const ci = labels.findIndex(l => l.toLowerCase() === q.toLowerCase());
    if (ci >= 0) return ci + 1;
  }

  // Numeric fallback (PDF index or book page number)
  const n = parseInt(q, 10);
  if (!isNaN(n) && n >= 1 && n <= numPages) return n;

  return null;
}

/**
 * Returns true if labels differ from raw page numbers, meaning the PDF has
 * non-trivial labels (roman numerals, offsets, etc.).
 */
export function hasNonTrivialLabels(labels: string[] | null): boolean {
  if (!labels || labels.length === 0) return false;
  return labels.some((l, i) => l !== String(i + 1));
}
