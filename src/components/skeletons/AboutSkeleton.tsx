import { Skeleton } from "@/components/ui/skeleton";
import { SiteFooter } from "@/components/SiteFooter";

export function AboutSkeleton() {
  return (
    <div className="flex min-h-screen flex-col animate-pulse">
      {/* Hero Section Skeleton */}
      <section className="relative overflow-hidden border-b border-border/40 bg-secondary/20 pt-24 pb-16">
        <div className="mx-auto max-w-5xl px-4 relative z-10 text-center">
          <Skeleton className="h-6 w-40 rounded-full mx-auto mb-6" />
          <Skeleton className="h-12 max-w-xl mx-auto mb-6" />
          <Skeleton className="h-6 max-w-2xl mx-auto mb-2" />
          <Skeleton className="h-6 max-w-lg mx-auto" />
        </div>
      </section>

      <main className="flex-1">
        {/* Features Section Skeleton */}
        <section className="mx-auto max-w-5xl px-4 py-20">
          <div className="text-center mb-12">
            <Skeleton className="h-10 w-80 mx-auto mb-4" />
            <Skeleton className="h-4 max-w-xl mx-auto" />
          </div>
          
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-card border border-border/50 rounded-2xl p-6">
                <Skeleton className="h-12 w-12 rounded-xl mb-4" />
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-full mb-1" />
                <Skeleton className="h-4 w-5/6" />
              </div>
            ))}
          </div>
        </section>

        {/* User Guide Section Skeleton */}
        <section className="border-t border-border/40 bg-card py-20">
          <div className="mx-auto max-w-5xl px-4">
            <div className="mb-16">
              <Skeleton className="h-8 w-40 rounded-full mb-4" />
              <Skeleton className="h-10 max-w-md mb-4" />
              <Skeleton className="h-6 max-w-3xl mb-2" />
              <Skeleton className="h-6 max-w-2xl" />
            </div>

            <div className="space-y-12">
              {[1, 2].map((i) => (
                <div key={i} className="flex flex-col md:flex-row gap-8 bg-background p-8 rounded-3xl border border-border/50">
                  <Skeleton className="h-16 w-16 rounded-2xl shrink-0" />
                  <div className="flex-1">
                    <Skeleton className="h-8 w-64 mb-4" />
                    <Skeleton className="h-4 w-full mb-2" />
                    <Skeleton className="h-4 w-5/6 mb-2" />
                    <Skeleton className="h-4 w-4/5" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      
      <SiteFooter />
    </div>
  );
}
