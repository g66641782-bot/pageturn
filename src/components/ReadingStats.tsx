import { Clock, Target, CalendarDays, TrendingUp } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";

interface ReadingStatsProps {
  totalTimeMs: number;
  sessionTimeMs: number;
  pagesRead: number;
  dailyGoalMinutes?: number;
}

export function ReadingStats({ totalTimeMs, sessionTimeMs, pagesRead, dailyGoalMinutes = 30 }: ReadingStatsProps) {
  const formatTime = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    if (mins < 60) return `${mins} min`;
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}h ${remMins}m`;
  };

  const sessionMins = Math.floor(sessionTimeMs / 60000);
  const progress = Math.min(100, (sessionMins / dailyGoalMinutes) * 100);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
          <Clock className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-4 flex flex-col gap-4 font-sans" align="end">
        <div className="flex items-center gap-2 pb-2 border-b border-border">
          <TrendingUp className="w-4 h-4 text-primary" />
          <h3 className="font-medium text-sm">Reading Stats</h3>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" strokeWidth="4" className="text-muted" />
              <circle 
                cx="32" cy="32" r="28" fill="none" stroke="currentColor" strokeWidth="4" 
                className="text-primary transition-all duration-1000 ease-out"
                strokeDasharray={`${2 * Math.PI * 28}`}
                strokeDashoffset={`${2 * Math.PI * 28 * (1 - progress / 100)}`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xs font-bold">{Math.round(progress)}%</span>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-xs text-muted-foreground">Daily Goal: {dailyGoalMinutes}m</p>
            <p className="text-sm font-medium">Session: {formatTime(sessionTimeMs)}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="bg-muted/50 p-2 rounded-md flex flex-col">
            <span className="text-xs text-muted-foreground">Total Time</span>
            <span className="font-medium">{formatTime(totalTimeMs)}</span>
          </div>
          <div className="bg-muted/50 p-2 rounded-md flex flex-col">
            <span className="text-xs text-muted-foreground">Pages Read</span>
            <span className="font-medium">{pagesRead}</span>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}