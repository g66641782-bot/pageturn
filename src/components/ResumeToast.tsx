import { Button } from "@/components/ui/button";

interface ResumeToastProps {
  page: number;
  onResume: () => void;
  onDismiss: () => void;
}

export function ResumeToast({ page, onResume, onDismiss }: ResumeToastProps) {
  return (
    <div className="fixed bottom-6 right-6 z-50 bg-card border border-border shadow-lg rounded-lg p-4 max-w-sm flex flex-col gap-3 animate-in slide-in-from-bottom-5">
      <p className="text-sm">Resume reading from page {page}?</p>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onDismiss}>Dismiss</Button>
        <Button size="sm" onClick={onResume}>Resume</Button>
      </div>
    </div>
  );
}