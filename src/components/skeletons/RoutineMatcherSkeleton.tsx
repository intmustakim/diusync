import { Users, CalendarClock } from "lucide-react";

export function RoutineMatcherSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-background animate-pulse">
      <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:py-12">
        {/* Header Skeleton */}
        <div className="text-center mb-12 relative flex flex-col items-center">
          <div className="h-12 w-64 rounded-xl bg-muted/60 mb-4" />
          <div className="h-5 w-full max-w-lg rounded-md bg-muted/60" />
          <div className="h-5 w-3/4 max-w-md rounded-md bg-muted/60 mt-2" />
        </div>

        {/* Participants Card Skeleton */}
        <div className="rounded-3xl border border-border/50 bg-card/40 p-6 sm:p-8 shadow-xl mb-12">
          <div className="mb-5 flex items-center gap-2">
            <div className="p-2 rounded-xl bg-primary/10">
              <Users className="h-5 w-5 text-primary opacity-50" />
            </div>
            <div className="h-6 w-32 rounded-lg bg-muted/60" />
          </div>
          
          <div className="flex flex-wrap gap-2 mb-6">
            <div className="h-8 w-24 rounded-full bg-muted/60" />
            <div className="h-8 w-32 rounded-full bg-muted/60" />
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <div className="h-10 w-full sm:w-[250px] shrink-0 rounded-xl bg-muted/60" />
            <div className="h-10 w-full sm:flex-1 rounded-xl bg-muted/60" />
          </div>
        </div>

        {/* Placeholder / Loading State Skeleton */}
        <div className="rounded-3xl border border-dashed border-border/60 bg-card/20 p-12 text-center">
          <div className="mx-auto h-16 w-16 rounded-full bg-muted/50 flex items-center justify-center mb-5">
            <CalendarClock className="h-8 w-8 text-muted-foreground/30" />
          </div>
          <div className="h-6 w-48 rounded-lg bg-muted/60 mx-auto" />
          <div className="h-4 w-64 rounded-md bg-muted/60 mx-auto mt-3" />
        </div>
      </div>
    </div>
  );
}
