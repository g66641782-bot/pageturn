import * as pdfjsLib from 'pdfjs-dist';

export interface ParsedPDF {
  numPages: number;
  metadata: {
    title?: string;
    author?: string;
  };
  outline?: any[];
}

export async function parsePDF(arrayBuffer: ArrayBuffer, onProgress?: (progress: number) => void): Promise<{ document: pdfjsLib.PDFDocumentProxy, parsed: ParsedPDF }> {
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  
  if (onProgress) {
    loadingTask.onProgress = (progressData: { loaded: number; total: number }) => {
      if (progressData.total > 0) {
        onProgress(Math.min(100, (progressData.loaded / progressData.total) * 100));
      }
    };
  }

  const document = await loadingTask.promise;
  const numPages = document.numPages;
  
  let metadata: { title?: string; author?: string } = {};
  try {
    const meta = await document.getMetadata();
    metadata.title = (meta.info as any)?.Title;
    metadata.author = (meta.info as any)?.Author;
  } catch (e) {
    console.warn("Could not extract metadata", e);
  }

  let outline;
  try {
    outline = await document.getOutline();
  } catch (e) {
    console.warn("Could not extract outline", e);
  }

  return {
    document,
    parsed: {
      numPages,
      metadata,
      outline
    }
  };
}
