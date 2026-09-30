import { Card, CardContent } from "@/components/ui/card";
import { SiteFooter } from "@/components/SiteFooter";

export function FacultyProfileSkeleton() {
  return (
    <div className="flex min-h-screen flex-col animate-pulse">
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-12 flex flex-col gap-8">
        <div className="mb-2 h-4 w-32 rounded bg-muted/60" />
        
        {/* Profile Header */}
        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
          <div className="h-32 bg-muted/40 sm:h-48" />
          <div className="relative px-6 pb-8 sm:px-10 sm:pb-10">
            <div className="-mt-16 sm:-mt-20 flex flex-col sm:flex-row items-center sm:items-end gap-6">
              <div className="h-32 w-32 shrink-0 rounded-full border-4 border-card bg-muted/60 sm:h-40 sm:w-40" />
              <div className="flex-1 space-y-3 pt-4 sm:pt-0 pb-2 text-center sm:text-left">
                <div className="h-8 w-48 rounded bg-muted/60 sm:h-10 sm:w-64 mx-auto sm:mx-0" />
                <div className="h-5 w-32 rounded bg-muted/60 mx-auto sm:mx-0" />
              </div>
              <div className="flex w-full sm:w-auto items-center justify-center gap-3 mt-4 sm:mt-0 pb-2">
                <div className="h-10 w-32 rounded-xl bg-muted/60" />
                <div className="h-10 w-32 rounded-xl bg-muted/60" />
              </div>
            </div>
            
            <div className="mt-8 flex flex-wrap justify-center sm:justify-start gap-4 sm:gap-6">
              <div className="h-8 w-32 rounded-full bg-muted/60" />
              <div className="h-8 w-32 rounded-full bg-muted/60" />
              <div className="h-8 w-32 rounded-full bg-muted/60" />
              <div className="h-8 w-32 rounded-full bg-muted/60" />
            </div>
          </div>
        </div>

        {/* Assigned Batches */}
        <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm">
          <div className="mb-6 h-6 w-48 rounded bg-muted/60" />
          <div className="flex flex-wrap gap-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-10 w-24 rounded-xl bg-muted/60" />
            ))}
          </div>
        </div>

        {/* Routine Section */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-sm">
            <div className="h-6 w-48 rounded bg-muted/60" />
            <div className="flex items-center gap-3">
              <div className="h-10 w-32 rounded-xl bg-muted/60" />
              <div className="h-10 w-24 rounded-xl bg-muted/60" />
            </div>
          </div>

          <div className="space-y-8">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 lg:gap-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-28 rounded-2xl bg-muted/60" />
              ))}
            </div>
            <div className="h-64 rounded-2xl bg-muted/60" />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
