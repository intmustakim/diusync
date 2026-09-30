import { Blocks, BookOpen, LayoutGrid, List, CheckCircle2 } from "lucide-react";

export function CustomRoutineSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-background animate-pulse">
      {/* Premium Header Skeleton */}
      <div className="relative shrink-0 overflow-hidden border-b border-border/40 bg-gradient-to-b from-primary/10 via-primary/5 to-background px-4 pb-6 pt-6">
        <div className="absolute right-0 top-0 p-8 opacity-10 pointer-events-none">
          <Blocks className="h-48 w-48 rotate-12 blur-sm" />
        </div>
        
        <div className="container relative z-10 mx-auto flex max-w-6xl flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="mb-2 h-10 w-64 rounded bg-muted/60" />
            <div className="h-4 w-96 max-w-[80vw] rounded bg-muted/60" />
            <div className="mt-1 h-4 w-72 max-w-[70vw] rounded bg-muted/60" />
          </div>

          <div className="h-12 w-48 rounded-2xl bg-muted/60" />
        </div>
      </div>

      {/* Mobile Tabs Skeleton */}
      <div className="container mx-auto mt-6 shrink-0 px-4 lg:hidden">
        <div className="flex rounded-2xl border border-border/50 bg-secondary/50 p-1.5">
          <div className="h-10 flex-1 rounded-xl bg-background shadow-sm" />
          <div className="h-10 flex-1 rounded-xl bg-transparent" />
        </div>
      </div>

      {/* Main Content Workspace Skeleton */}
      <div className="container mx-auto flex flex-1 max-w-6xl overflow-hidden px-4 pb-28 pt-6">
        <div className="grid h-full w-full gap-8 lg:grid-cols-2">
          
          {/* Left Column: Explorer */}
          <div className="flex h-[calc(100vh-320px)] flex-col overflow-hidden rounded-[2rem] border border-border/50 bg-card shadow-sm lg:h-[calc(100vh-230px)]">
            <div className="shrink-0 border-b border-border/50 bg-secondary/20 p-5">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-black text-muted-foreground">
                <BookOpen className="h-5 w-5" />
                Find Classes
              </h2>
              
              <div className="mb-4 grid grid-cols-3 gap-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex flex-col gap-1.5">
                    <div className="h-3 w-12 rounded bg-muted/60" />
                    <div className="h-11 w-full rounded-xl bg-muted/60" />
                  </div>
                ))}
              </div>

              <div className="h-11 w-full rounded-xl bg-muted/60" />
            </div>

            <div className="flex-1 overflow-y-auto bg-background/50 p-4">
              <div className="flex flex-col gap-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="rounded-[1.25rem] border border-border/50 bg-card p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <div className="h-4 w-10 rounded-md bg-muted/60" />
                          <div className="h-4 w-24 rounded bg-muted/60" />
                        </div>
                        <div className="mt-1 h-5 w-3/4 rounded bg-muted/60" />
                        <div className="mt-2 h-4 w-20 rounded bg-muted/60" />
                        
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          <div className="h-5 w-16 rounded-md bg-muted/60" />
                          <div className="h-5 w-20 rounded bg-muted/60" />
                        </div>
                      </div>
                      <div className="h-11 w-11 shrink-0 rounded-2xl bg-muted/60" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Cart (Hidden on mobile usually, but we show skeleton side by side on desktop) */}
          <div className="hidden h-[calc(100vh-230px)] flex-col overflow-hidden rounded-[2rem] border border-border/50 bg-gradient-to-br from-secondary/30 to-background shadow-sm lg:flex">
            <div className="shrink-0 border-b border-border/50 bg-card p-5">
              <h2 className="flex items-center justify-between text-lg font-black text-muted-foreground">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5" />
                  My Routine Cart
                </span>
                <div className="h-6 w-24 rounded-full bg-muted/60" />
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <div className="flex flex-col gap-6">
                {[1, 2].map((day) => (
                  <div key={day} className="space-y-3 rounded-[1.5rem] border border-border/50 bg-card p-4 shadow-sm">
                    <div className="h-6 w-24 rounded bg-muted/60" />
                    <div className="ml-2 flex flex-col gap-2">
                      {[1, 2, 3].map((cls) => (
                        <div key={cls} className="flex items-center py-1">
                          <div className="ml-1 h-8 w-8 shrink-0 rounded-full border-4 border-card bg-muted/60" />
                          <div className="ml-3 flex-1 rounded-2xl border border-border/50 bg-secondary/30 p-3.5">
                            <div className="mb-1.5 flex items-center gap-2">
                              <div className="h-4 w-12 rounded-md bg-muted/60" />
                              <div className="h-4 w-24 rounded bg-muted/60" />
                            </div>
                            <div className="h-4 w-3/4 rounded bg-muted/60" />
                            <div className="mt-2 flex items-center gap-3">
                              <div className="h-3 w-16 rounded bg-muted/60" />
                              <div className="h-3 w-20 rounded bg-muted/60" />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
