import { UploadCloud, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";

interface UploadScreenProps {
  onFileSelect: (file: File) => void;
  loading: boolean;
  progress: number;
  error: string | null;
}

export function UploadScreen({ onFileSelect, loading, progress, error }: UploadScreenProps) {
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type === "application/pdf") {
      onFileSelect(file);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === "application/pdf") {
      onFileSelect(file);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors duration-500 font-sans">
      <header className="p-6 flex items-center gap-2">
        <BookOpen className="w-6 h-6 text-primary" />
        <span className="font-serif font-semibold text-xl tracking-tight">PageTurn</span>
      </header>
      
      <main className="flex-1 flex flex-col items-center justify-center p-6">
        <div className="max-w-xl w-full">
          <div className="text-center mb-10">
            <h1 className="text-4xl font-serif mb-4 text-foreground">Your Private Reading Sanctuary</h1>
            <p className="text-muted-foreground text-lg">A crafted space for your PDF books. No tracking, no backend.</p>
          </div>

          {!loading ? (
            <div
              className="border-2 border-dashed border-primary/30 rounded-xl p-12 flex flex-col items-center justify-center transition-all hover:border-primary/60 hover:bg-card/50 cursor-pointer bg-card shadow-sm"
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => document.getElementById('file-upload')?.click()}
            >
              <input
                id="file-upload"
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={handleChange}
              />
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-6">
                <UploadCloud className="w-10 h-10 text-primary" />
              </div>
              <h3 className="text-2xl font-serif mb-2">Drop your PDF here</h3>
              <p className="text-muted-foreground mb-6">or click to browse your files</p>
              <Button size="lg" className="px-8 shadow-md hover:shadow-lg transition-shadow">
                Browse File
              </Button>
              {error && (
                <p className="text-destructive mt-4 text-sm bg-destructive/10 px-4 py-2 rounded-md">{error}</p>
              )}
            </div>
          ) : (
            <div className="border border-border rounded-xl p-12 flex flex-col items-center justify-center bg-card shadow-sm">
              <div className="w-16 h-16 rounded-full border-4 border-primary/20 border-t-primary animate-spin mb-6" />
              <h3 className="text-xl font-serif mb-4">Preparing your book…</h3>
              <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-primary transition-all duration-300 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}