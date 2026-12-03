import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <Skeleton key={idx} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <Skeleton className="h-96 rounded-xl lg:col-span-7" />
        <Skeleton className="h-96 rounded-xl lg:col-span-5" />
        <Skeleton className="h-64 rounded-xl lg:col-span-4" />
        <Skeleton className="h-64 rounded-xl lg:col-span-8" />
      </div>
    </div>
  );
}

export function ChatwootCardSkeleton() {
  return <Skeleton className="h-72 rounded-xl lg:col-span-8" />;
}
