import { cn } from "@/lib/utils";

interface SessionProgressProps {
  current: number;
  total: number;
}

export function SessionProgress({ current, total }: SessionProgressProps) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn(
              "block size-1.5 rounded-full transition-colors duration-300",
              i < current
                ? "bg-primary"
                : i === current
                  ? "bg-primary/60"
                  : "bg-border"
            )}
          />
        ))}
      </div>
      <span className="text-xs text-muted-foreground">
        {current + 1} of {total}
      </span>
    </div>
  );
}
