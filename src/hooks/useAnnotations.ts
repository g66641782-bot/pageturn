import { useState, useEffect } from 'react';
import { getStorageItem, setStorageItem } from '../utils/storage';

export interface Annotation {
  id: string;
  page: number;
  xPercent: number;
  yPercent: number;
  content: string;
  drawing?: string; // base64 PNG data URL of freehand drawing
  timestamp: number;
}

export function useAnnotations(fileKey: string | null) {
  const [annotations, setAnnotations] = useState<Annotation[]>([]);

  useEffect(() => {
    if (!fileKey) return;
    setAnnotations(getStorageItem(`annotations_${fileKey}`, []));
  }, [fileKey]);

  const addAnnotation = (annotation: Omit<Annotation, 'id' | 'timestamp'>): Annotation => {
    const newAnnotation: Annotation = {
      ...annotation,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
    };
    if (fileKey) {
      setAnnotations(prev => {
        const next = [...prev, newAnnotation];
        setStorageItem(`annotations_${fileKey}`, next);
        return next;
      });
    }
    return newAnnotation;
  };

  const updateAnnotation = (id: string, patch: Partial<Pick<Annotation, 'content' | 'drawing'>>) => {
    if (!fileKey) return;
    setAnnotations(prev => {
      const next = prev.map(a => a.id === id ? { ...a, ...patch } : a);
      setStorageItem(`annotations_${fileKey}`, next);
      return next;
    });
  };

  const deleteAnnotation = (id: string) => {
    if (!fileKey) return;
    setAnnotations(prev => {
      const next = prev.filter(a => a.id !== id);
      setStorageItem(`annotations_${fileKey}`, next);
      return next;
    });
  };

  return { annotations, addAnnotation, updateAnnotation, deleteAnnotation };
}
