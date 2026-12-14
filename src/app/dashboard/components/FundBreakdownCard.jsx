import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/utils/helpers";

const FundBreakdownCard = ({ loading, items, currency }) => (
  <Card className="gap-0 lg:col-span-5">
    <CardHeader>
      <CardTitle>Fund Breakdown</CardTitle>
      <CardAction>
        <Link
          href="/dashboard/fund-breakdown"
          className={buttonVariants({ variant: "link", size: "sm", className: "h-auto px-0" })}
        >
          Details
        </Link>
      </CardAction>
    </CardHeader>

    <CardContent>
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-10 w-full rounded-lg" />
          ))}
        </div>
      ) : items.length ? (
        <div className="space-y-4">
          {items.map((f) => (
            <div key={f.label}>
              <div className="mb-2 flex justify-between gap-3 text-sm">
                <span className="truncate text-foreground">{f.label}</span>
                <span className="shrink-0 font-medium text-foreground">
                  {formatCurrency(f.amount, currency)}
                </span>
              </div>
              <Progress value={Number(f.percent ?? 0)} trackClassName="h-2" />
            </div>
          ))}
        </div>
      ) : (
        <Empty className="border-0 p-4">
          <EmptyHeader>
            <EmptyTitle>No breakdown available.</EmptyTitle>
          </EmptyHeader>
        </Empty>
      )}
    </CardContent>
  </Card>
);

export default FundBreakdownCard;
