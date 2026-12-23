"use client";

import Link from "next/link";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const ScheduleDonorCard = ({ schedule, loading = false }) => {
  const donorDisplay = schedule?.donorDisplay && typeof schedule.donorDisplay === "object" ? schedule.donorDisplay : null;
  const label = String(donorDisplay?.label || "Unknown donor");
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

  return (
    <Card className="ring-0">
      <CardHeader>
        <CardTitle>Donor</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-40 rounded-md" />
              <Skeleton className="h-3 w-56 rounded-md" />
            </div>
            <Skeleton className="h-4 w-24 rounded-md" />
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar className="size-10">
                <AvatarFallback className="text-sm font-semibold">{initials || "?"}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-foreground">{label}</div>
                {email ? <div className="mt-0.5 truncate text-xs text-muted-foreground">{email}</div> : null}
                {organization ? <div className="mt-0.5 truncate text-xs text-muted-foreground">{organization}</div> : null}
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-2 sm:items-end">
              {donorDisplay ? (
                <div className="text-xs text-muted-foreground">
                  Marketing consent:{" "}
                  <span className="font-medium text-foreground">{marketingConsent ? "Yes" : "No"}</span>
                </div>
              ) : null}
              {donorKey ? (
                <Link
                  href={`/admin/donors/${encodeURIComponent(donorKey)}`}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  View full profile
                </Link>
              ) : (
                <span className="text-xs text-muted-foreground">Profile unavailable</span>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ScheduleDonorCard;
