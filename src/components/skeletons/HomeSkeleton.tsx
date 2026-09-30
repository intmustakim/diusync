import { Skeleton } from "@/components/ui/skeleton";

export function HomeSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <main className="flex-1">
        <section className="relative border-b border-border overflow-hidden">
          <div className="relative mx-auto max-w-5xl px-4 py-10 text-center sm:py-28">
            <Skeleton className="h-4 w-32 mx-auto mb-6" />
            <Skeleton className="h-12 sm:h-20 w-3/4 mx-auto mb-4" />
            <Skeleton className="h-12 sm:h-20 w-1/2 mx-auto mb-6" />
            <Skeleton className="h-6 w-2/3 mx-auto mb-10" />

            {/* Search Box Skeleton */}
            <div className="mx-auto mt-10 max-w-3xl text-left">
              <Skeleton className="h-16 w-full rounded-2xl" />
            </div>

            {/* Grid Skeleton */}
            <div className="mx-auto mt-8 sm:mt-10 grid max-w-2xl grid-cols-3 gap-2 sm:gap-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-24 sm:h-32 w-full rounded-2xl sm:rounded-3xl" />
              ))}
            </div>
          </div>
        </section>

        {/* Features Skeleton */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:py-16 flex gap-4 overflow-hidden">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 w-full md:w-1/2 lg:w-1/3 rounded-2xl shrink-0" />
          ))}
        </section>
      </main>
    </div>
  );
}
