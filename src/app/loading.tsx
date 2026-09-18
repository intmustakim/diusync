import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-4">
        <div className="relative flex items-center justify-center">
          <div className="absolute h-16 w-16 animate-ping rounded-full bg-primary/20" />
          <Loader2 className="relative h-12 w-12 animate-spin text-primary" />
        </div>
        <div className="flex flex-col items-center gap-1 text-center">
          <h3 className="text-lg font-semibold tracking-tight text-foreground">
            Loading...
          </h3>
          <p className="text-sm text-muted-foreground animate-pulse">
            Getting things ready for you
          </p>
        </div>
      </div>
    </div>
  );
}
