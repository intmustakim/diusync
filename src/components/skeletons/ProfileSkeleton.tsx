import { Skeleton } from "@/components/ui/skeleton";

export function ProfileSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <div className="bg-primary/5 pb-16 pt-8 px-4 rounded-b-[40px] border-b border-border/40 relative overflow-hidden">
        <div className="container mx-auto max-w-2xl relative z-10">
          <Skeleton className="h-6 w-8 mb-4" /> {/* Back button */}
          <div className="flex flex-col items-center mt-6">
            <Skeleton className="h-28 w-28 rounded-full mb-4" />
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-5 w-32 mb-4" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto max-w-2xl px-4 -mt-8 relative z-20 space-y-6 pb-20">
        {/* Info Card */}
        <div className="bg-card rounded-3xl p-6 shadow-sm border border-border/40 space-y-6">
          <div>
            <Skeleton className="h-5 w-32 mb-4" />
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-16 w-full rounded-2xl" />
            </div>
          </div>
        </div>

        {/* Access Code Card */}
        <div className="bg-card rounded-3xl p-6 shadow-sm border border-border/40">
          <Skeleton className="h-5 w-48 mb-4" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>

        {/* CR Features */}
        <div className="bg-card rounded-3xl p-6 shadow-sm border border-border/40">
          <Skeleton className="h-5 w-48 mb-4" />
          <div className="space-y-3">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
