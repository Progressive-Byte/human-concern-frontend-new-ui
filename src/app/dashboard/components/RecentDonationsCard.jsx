import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { AddOnList } from "@/components/common/AddOnList";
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

const CAUSE_TONES = {
  Zakat: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Sadaqah: "border-amber-200 bg-amber-50 text-amber-700",
  Emergency: "border-red-200 bg-red-50 text-red-700",
  Fitrana: "border-blue-200 bg-blue-50 text-blue-700",
};

const RecentDonationsCard = ({ loading, donations }) => (
  <Card className="gap-0 lg:col-span-7">
    <CardHeader>
      <CardTitle>Recent Donations</CardTitle>
      <CardAction>
        <Link
          href="/dashboard/donation-history"
          className={buttonVariants({ variant: "link", size: "sm", className: "h-auto px-0" })}
        >
          View All →
        </Link>
      </CardAction>
    </CardHeader>

    <CardContent>
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : donations.length ? (
        <div>
          {donations.map((d, index) => (
            <div
              key={d.id}
              className={`flex items-center justify-between py-3 ${
                index !== donations.length - 1 ? "border-b" : ""
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
                  <ReceiptText className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{d.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{d.date || "—"}</p>
                  <AddOnList addons={d.addons} currency={d.currency} className="mt-1.5" max={2} />
                </div>
              </div>

              <div className="ml-3 flex shrink-0 flex-col items-end gap-1 text-right">
                <p className="text-sm font-semibold text-foreground">
                  {formatCurrency(d.amount, d.currency)}
                </p>
                <Badge
                  variant="outline"
                  className={CAUSE_TONES[d.cause] || "bg-muted text-muted-foreground"}
                >
                  {d.cause}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Empty className="border-0 p-4">
          <EmptyHeader>
            <EmptyTitle>No recent donations.</EmptyTitle>
          </EmptyHeader>
        </Empty>
      )}
    </CardContent>
  </Card>
);

export default RecentDonationsCard;
