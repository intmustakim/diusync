import { Skeleton } from "@/components/ui/skeleton";

export function RoutineSkeleton() {
  return (
    <div className="flex min-h-screen flex-col">
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-8 sm:px-4 sm:py-10">
        <section className="overflow-hidden rounded-3xl border border-border bg-navy shadow-sm">
          <div className="px-4 py-8 text-center sm:px-6 sm:py-10">
            <Skeleton className="mx-auto h-12 w-12 rounded-xl mb-4" />
            <Skeleton className="h-8 w-64 mx-auto mb-1" />
            <Skeleton className="h-4 w-48 mx-auto mb-6" />
            <Skeleton className="h-10 w-96 mx-auto mb-4" />
            <Skeleton className="h-8 w-64 mx-auto rounded-full mb-5" />
            <Skeleton className="h-3 w-48 mx-auto" />
          </div>
        </section>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Skeleton className="h-12 w-full sm:w-2/3 rounded-xl" />
          <div className="flex w-full sm:w-auto flex-col sm:flex-row items-center gap-3">
            <Skeleton className="h-12 w-full sm:w-32 rounded-xl" />
            <Skeleton className="h-12 w-full sm:w-40 rounded-xl" />
          </div>
        </div>

        <div className="mt-8 space-y-8">
          <Skeleton className="h-[400px] w-full rounded-2xl" />
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-32 w-full rounded-2xl" />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
