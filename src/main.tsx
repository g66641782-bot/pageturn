import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import "./pdfSetup";
import * as pdfjsLib from "pdfjs-dist";

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs`;

createRoot(document.getElementById("root")!).render(<App />);
