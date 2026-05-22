import { useState, useCallback } from 'react';
import { getStorageItem, setStorageItem } from '../utils/storage';
import { getPDF, storePDF } from '../utils/idbStorage';
import { parsePDF, ParsedPDF } from '../utils/pdfParser';
import { PDFDocumentProxy } from 'pdfjs-dist';

export function usePDF() {
  const [document, setDocument] = useState<PDFDocumentProxy | null>(null);
  const [parsed, setParsed] = useState<ParsedPDF | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [fileKey, setFileKey] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');

  const loadPDF = useCallback(async (file: File) => {
    setLoading(true);
    setProgress(0);
    setError(null);

    const key = `${file.name}_${file.size}`;
    setFileKey(key);
    setFileName(file.name);

    try {
      let buffer = await getPDF(key);
      if (!buffer) {
        buffer = await file.arrayBuffer();
        await storePDF(key, buffer);
      }

      const { document, parsed } = await parsePDF(buffer, setProgress);
      setDocument(document);
      setParsed(parsed);
      setLoading(false);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to load PDF');
      setLoading(false);
    }
  }, []);

  return {
    document,
    parsed,
    loading,
    progress,
    error,
    fileKey,
    fileName,
    loadPDF
  };
}