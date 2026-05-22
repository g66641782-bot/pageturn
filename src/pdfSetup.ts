import { pdfjs } from 'react-pdf';

// This dynamically grabs the exact older v3 version string that react-pdf 7.7.1 expects
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`;