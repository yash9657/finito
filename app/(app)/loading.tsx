import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="page-container" role="status">
      <span className="sr-only">Loading workspace</span>
      <Skeleton className="mb-4 h-9 w-56" />
      <Skeleton className="mb-10 h-5 w-72 max-w-full" />
      <div className="space-y-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-11 w-full" />
        ))}
      </div>
    </div>
  );
}
