import { cn } from "@/lib/utils";

interface DividerProps {
  orientation?: "horizontal" | "vertical";
  className?: string;
}

export function Divider({ orientation = "horizontal", className }: DividerProps) {
  if (orientation === "vertical") {
    return (
      <div
        aria-hidden="true"
        className={cn("w-px bg-industrial/35 self-stretch", className)}
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className={cn("h-px w-full bg-industrial/30", className)}
    />
  );
}
