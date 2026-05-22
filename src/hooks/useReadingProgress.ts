import { useState, useEffect } from 'react';
import { getStorageItem, setStorageItem } from '../utils/storage';

export function useReadingProgress(fileKey: string | null, numPages: number) {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [bookmarks, setBookmarks] = useState<any[]>([]);

  useEffect(() => {
    if (!fileKey) return;
    const savedPage = getStorageItem<number>(`last_page_${fileKey}`, 1);
    if (savedPage > 0 && savedPage <= numPages) {
      setCurrentPage(savedPage);
    }
    setBookmarks(getStorageItem<any[]>(`bookmarks_${fileKey}`, []));
  }, [fileKey, numPages]);

  const goToPage = (page: number) => {
    if (page > 0 && page <= numPages) {
      setCurrentPage(page);
      if (fileKey) {
        setStorageItem(`last_page_${fileKey}`, page);
      }
    }
  };

  const toggleBookmark = (page: number, text: string = '') => {
    if (!fileKey) return;
    const existing = bookmarks.find(b => b.page === page);
    let newBookmarks;
    if (existing) {
      newBookmarks = bookmarks.filter(b => b.page !== page);
    } else {
      newBookmarks = [...bookmarks, { page, text, timestamp: Date.now() }];
    }
    setBookmarks(newBookmarks);
    setStorageItem(`bookmarks_${fileKey}`, newBookmarks);
  };

  return {
    currentPage,
    goToPage,
    bookmarks,
    toggleBookmark,
    isBookmarked: (page: number) => bookmarks.some(b => b.page === page)
  };
}
