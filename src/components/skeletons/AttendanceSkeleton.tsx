import { Skeleton } from "@/components/ui/skeleton";
import { GraduationCap } from "lucide-react";

export function AttendanceSkeleton() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Premium Header Skeleton */}
      <div className="relative overflow-hidden bg-gradient-to-b from-primary/10 via-primary/5 to-background border-b border-border/40 pb-6 pt-8 px-4">
        <div className="absolute top-0 right-0 p-8 opacity-20 pointer-events-none">
          <GraduationCap className="w-48 h-48 text-primary rotate-12 blur-sm" />
        </div>
        
        <div className="container mx-auto max-w-2xl relative z-10">
          <Skeleton className="h-10 w-64 mb-4" />
          <Skeleton className="h-4 w-72" />
        </div>
      </div>

      <div className="flex-1 container mx-auto max-w-2xl px-4 py-8">
        
        {/* Toggle Tabs Skeleton */}
        <div className="flex bg-secondary/50 p-1.5 rounded-2xl mb-8 border border-border/50">
          <Skeleton className="h-11 w-full rounded-xl mr-2" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>

        {/* Content Skeleton */}
        <div className="space-y-4">
          <Skeleton className="h-[120px] w-full rounded-3xl" />
          <Skeleton className="h-[120px] w-full rounded-3xl" />
          <Skeleton className="h-[120px] w-full rounded-3xl" />
        </div>
      </div>
    </div>
  );
}
