import { useState, useEffect } from 'react';
import { getStorageItem, setStorageItem } from '../utils/storage';

export function useNotebook(fileKey: string | null) {
  const [pages, setPages] = useState<any[]>([]);
  const [flashcards, setFlashcards] = useState<any[]>([]);

  useEffect(() => {
    if (!fileKey) return;
    setPages(getStorageItem(`notebook_pages_${fileKey}`, []));
    setFlashcards(getStorageItem(`flashcards_${fileKey}`, []));
  }, [fileKey]);

  const savePage = (page: any) => {
    if (!fileKey) return;
    const newPages = [...pages.filter(p => p.id !== page.id), page];
    setPages(newPages);
    setStorageItem(`notebook_pages_${fileKey}`, newPages);
  };

  const deletePage = (id: string) => {
    if (!fileKey) return;
    const newPages = pages.filter(p => p.id !== id);
    setPages(newPages);
    setStorageItem(`notebook_pages_${fileKey}`, newPages);
  };

  const saveFlashcard = (card: any) => {
    if (!fileKey) return;
    const newCards = [...flashcards.filter(c => c.id !== card.id), card];
    setFlashcards(newCards);
    setStorageItem(`flashcards_${fileKey}`, newCards);
  };
  
  const deleteFlashcard = (id: string) => {
    if (!fileKey) return;
    const newCards = flashcards.filter(c => c.id !== id);
    setFlashcards(newCards);
    setStorageItem(`flashcards_${fileKey}`, newCards);
  };

  return {
    pages,
    savePage,
    deletePage,
    flashcards,
    saveFlashcard,
    deleteFlashcard
  };
}
