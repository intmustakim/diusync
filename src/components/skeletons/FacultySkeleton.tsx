import { Skeleton } from "@/components/ui/skeleton";

export function FacultySkeleton() {
  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex-1">
        <section className="relative border-b border-border/40 overflow-hidden">
          <div className="relative mx-auto max-w-6xl px-4 py-8 text-center sm:py-12">
            <Skeleton className="mx-auto h-12 w-12 rounded-2xl mb-6" />
            <Skeleton className="mx-auto h-12 w-64 mb-6" />
            <Skeleton className="mx-auto h-6 w-[80%] max-w-2xl" />
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-8">
          <div className="space-y-12">
            <div className="relative mx-auto max-w-3xl w-full z-10 mb-16 px-4">
              <div className="rounded-3xl border border-border/40 bg-background/80 p-4 sm:p-6">
                <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                  <Skeleton className="h-14 w-full md:flex-1 rounded-2xl" />
                  <Skeleton className="h-14 w-full md:w-64 shrink-0 rounded-2xl" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div
                  key={i}
                  className="flex flex-col rounded-2xl sm:rounded-3xl border border-border/50 p-4 sm:p-6"
                >
                  <div className="flex flex-col items-center text-center">
                    <Skeleton className="h-16 w-16 sm:h-24 sm:w-24 rounded-full mb-3 sm:mb-5" />
                    <Skeleton className="h-5 w-3/4 mb-2" />
                    <Skeleton className="h-3 w-1/2 mb-2" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                  <div className="mt-auto pt-4 sm:pt-6 border-t border-border/50 flex flex-col gap-2 sm:gap-3">
                    <Skeleton className="h-8 sm:h-10 w-full rounded-lg sm:rounded-xl" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
