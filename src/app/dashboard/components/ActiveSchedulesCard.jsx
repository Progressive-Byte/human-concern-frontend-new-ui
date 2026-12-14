import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/utils/helpers";

const ActiveSchedulesCard = ({ loading, schedules }) => (
  <Card className="gap-0">
    <CardHeader>
      <CardTitle>Active Schedules</CardTitle>
      <CardAction>
        <Link
          href="/dashboard/schedules"
          className={buttonVariants({ variant: "link", size: "sm", className: "h-auto px-0" })}
        >
          Manage All →
        </Link>
      </CardAction>
    </CardHeader>

    <CardContent>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-xl" />
          ))
        ) : schedules.length ? (
          schedules.map((s) => (
            <Card key={s.id} size="sm" className="gap-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Badge
                    variant="outline"
                    className="gap-1.5 border-emerald-200 bg-emerald-50 text-emerald-700"
                  >
                    <span className="size-2 rounded-full bg-emerald-600 animate-pulse" />
                    ACTIVE
                  </Badge>
                  <p className="mt-3 text-sm font-medium leading-snug text-foreground">{s.title}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-2xl font-semibold text-foreground">
                    {formatCurrency(s.amount, s.currency)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{s.frequency}</p>
                </div>
              </div>
              <div className="border-t pt-3 text-xs text-muted-foreground">
                Next donation:{" "}
                <span className="font-semibold text-foreground">{s.next || "—"}</span>
              </div>
            </Card>
          ))
        ) : (
          <Empty className="border-0 p-4 lg:col-span-3">
            <EmptyHeader>
              <EmptyTitle>No active schedules.</EmptyTitle>
            </EmptyHeader>
          </Empty>
        )}
      </div>
    </CardContent>
  </Card>
);

export default ActiveSchedulesCard;
