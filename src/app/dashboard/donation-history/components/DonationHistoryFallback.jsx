import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function DonationHistoryFallback() {
  return (
    <div className="flex-1 space-y-6 p-4 md:p-6">
      <Skeleton className="h-8 w-56 rounded-lg" />

      <div className="flex flex-col gap-3 sm:flex-row">
        <Skeleton className="h-8 flex-1 rounded-lg" />
        <Skeleton className="h-8 w-full rounded-lg sm:w-[190px]" />
      </div>

      <Card className="gap-0 overflow-hidden p-0">
        <div className="space-y-3 p-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-10 w-full rounded-md" />
          ))}
        </div>
      </Card>
    </div>
  );
}
