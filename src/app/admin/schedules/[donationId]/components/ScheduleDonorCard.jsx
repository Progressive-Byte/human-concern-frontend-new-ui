"use client";

import Link from "next/link";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const ScheduleDonorCard = ({ schedule, loading = false }) => {
  const donorDisplay = schedule?.donorDisplay && typeof schedule.donorDisplay === "object" ? schedule.donorDisplay : null;
  const label = String(donorDisplay?.label || "—");
  const email = donorDisplay?.email ? String(donorDisplay.email) : "";
  const donorKey = String(donorDisplay?.key || "").trim();
  const organization = String(donorDisplay?.organization || "").trim();
  const marketingConsent = donorDisplay?.marketingConsent === true;
  const initials = label
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toUpperCase();

  if (loading) {
    return (
      <Card className="hc-animate-fade-up hc-hover-lift">
        <CardContent className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-full" />
          <div className="min-w-0 flex-1">
            <Skeleton className="h-4 w-40 rounded-md" />
            <Skeleton className="mt-2 h-3 w-56 rounded-md" />
          </div>
          <Skeleton className="h-4 w-24 rounded-md" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="hc-animate-fade-up hc-hover-lift">
      <CardContent className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar className="size-10">
            <AvatarFallback className="text-sm font-semibold text-foreground">{initials || "—"}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-foreground">{label}</div>
            <div className="mt-1 truncate text-xs text-muted-foreground">{email || "—"}</div>
            {organization ? <div className="mt-1 truncate text-xs text-muted-foreground">{organization}</div> : null}
          </div>
        </div>

        <div className="shrink-0 text-right text-xs text-muted-foreground">
          {donorDisplay ? (
            <div>
              Marketing consent:{" "}
              <span className="font-semibold text-foreground">{marketingConsent ? "Yes" : "No"}</span>
            </div>
          ) : null}
          {donorKey ? (
            <Link
              href={`/admin/donors/${encodeURIComponent(donorKey)}`}
              className={buttonVariants({ variant: "link", size: "sm", className: "mt-1 h-auto p-0" })}
            >
              View Full Profile
            </Link>
          ) : (
            <div className="mt-1">View Full Profile</div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default ScheduleDonorCard;
