import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { pdfjs } from "react-pdf"; // Import from react-pdf instead of pdfjs-dist

// This forces react-pdf to dynamically fetch the exact legacy worker version it needs
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`;

createRoot(document.getElementById("root")!).render(<App />);