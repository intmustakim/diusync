import { Card, CardContent } from "@/components/ui/card";
import { SiteFooter } from "@/components/SiteFooter";

export function FacultyProfileSkeleton() {
  return (
    <div className="flex min-h-screen flex-col animate-pulse">
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-8 sm:px-4 sm:py-10">
        <div className="mb-6 h-4 w-32 rounded bg-muted/60" />
        
        <section className="overflow-hidden rounded-3xl border border-border bg-navy shadow-[var(--shadow-lift)]">
          <div className="px-4 py-8 text-center sm:px-6 sm:py-10">
            <div className="mx-auto h-12 w-12 rounded-xl bg-white/10" />
            <div className="mx-auto mt-4 h-8 w-48 rounded bg-white/10 sm:h-10" />
            <div className="mx-auto mt-2 h-4 w-32 rounded bg-white/10" />
            <div className="mx-auto mt-6 h-10 w-64 rounded bg-white/10 sm:h-12" />
            <div className="mx-auto mt-5 h-3 w-40 rounded bg-white/10" />
          </div>
        </section>

        <div className="mt-8">
          <Card className="overflow-hidden border-border/40 bg-card/40 sm:rounded-[2rem]">
            <CardContent className="p-8 sm:p-10">
              <div className="flex flex-col items-center gap-8 md:flex-row md:items-start md:gap-10">
                <div className="h-28 w-28 shrink-0 rounded-full bg-muted/60 sm:h-36 sm:w-36" />
                <div className="flex flex-1 flex-col items-center gap-4 text-center md:items-start md:text-left">
                  <div className="h-10 w-48 rounded bg-muted/60 sm:h-12 sm:w-64" />
                  <div className="h-6 w-32 rounded bg-muted/60" />
                  <div className="mt-2 flex w-full flex-wrap justify-center gap-3 md:justify-start">
                    <div className="h-10 w-40 rounded-full bg-muted/60" />
                    <div className="h-10 w-40 rounded-full bg-muted/60" />
                    <div className="h-10 w-32 rounded-full bg-muted/60" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-8 w-24 rounded-lg bg-muted/60" />
          ))}
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="h-12 w-full flex-1 rounded-xl bg-muted/60" />
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <div className="h-12 w-full rounded-xl bg-muted/60 sm:w-40" />
            <div className="h-12 w-full rounded-xl bg-muted/60 sm:w-40" />
          </div>
        </div>

        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 lg:gap-3">
             {[1, 2, 3, 4, 5, 6].map((i) => (
               <div key={i} className="h-28 rounded-2xl bg-muted/60" />
             ))}
          </div>
          <div className="h-64 rounded-2xl bg-muted/60" />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
