"use client";

import { ChevronLeft, Mail } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatDate } from "@/utils/helpers";
import DonorStatusPill from "./DonorStatusPill";

function initialsFrom(value) {
  const s = String(value || "").trim();
  if (!s) return "—";
  const parts = s.split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] || "";
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] || "" : "";
  const out = `${first}${last}`.toUpperCase();
  return out || "—";
}

function HeaderSkeleton() {
  return (
    <Card className="hc-animate-fade-up gap-0 py-0 ring-0">
      <CardContent className="space-y-3 px-5 py-4">
        <div className="flex items-center gap-4">
          <Skeleton className="size-16 rounded-full" />
          <div className="min-w-0">
            <Skeleton className="h-7 w-56 rounded-md" />
            <Skeleton className="mt-2 h-4 w-64 rounded-md" />
          </div>
        </div>
        <Skeleton className="h-8 w-32 rounded-lg" />
      </CardContent>
    </Card>
  );
}

const DonorDetailHeader = ({ donor, stats, loading, onSendEmail, onBack }) => {
  const backButton = onBack ? (
    <div>
      <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2 shrink-0 gap-1 px-2">
        <ChevronLeft />
        Donors
      </Button>
    </div>
  ) : null;

  if (loading) {
    return (
      <div className="space-y-4">
        {backButton}
        <HeaderSkeleton />
      </div>
    );
  }

  const name =
    String(donor?.name || "").trim() ||
    String([donor?.firstName, donor?.lastName].filter(Boolean).join(" ")).trim() ||
    String(donor?.email || "").trim() ||
    "Donor";
  const email = String(donor?.email || "").trim();
  const phone = String(donor?.phone || "").trim();
  const contact = [email, phone].filter(Boolean).join(" · ") || "—";
  const createdAt = donor?.createdAt || null;
  const donorType = String(donor?.donorType || donor?.type || "").toLowerCase();
  const isRegistered = donorType === "user";
  const lifetime = Number(stats?.lifetimeAmountUsd ?? stats?.totalDonated ?? donor?.totalDonated ?? 0);
  const lastDonationAt = stats?.lastDonationAt || donor?.lastDonationAt || null;

  return (
    <div className="space-y-4">
      {backButton}
      <Card className="hc-animate-fade-up gap-0 py-0 ring-0">
        <CardContent className="space-y-3 px-5 py-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <Avatar className="size-12 shrink-0">
                <AvatarFallback className="text-base font-semibold text-foreground">{initialsFrom(name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="text-xs font-medium text-muted-foreground">Donor</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <h1 className="min-w-0 truncate text-2xl font-semibold tracking-tight text-foreground">{name}</h1>
                  <Badge variant={isRegistered ? "outline" : "secondary"}>
                    {isRegistered ? "Registered" : "Guest"}
                  </Badge>
                  {isRegistered ? <DonorStatusPill status={donor?.status} /> : null}
                </div>
              </div>
            </div>
            <Button variant="outline" onClick={() => onSendEmail?.()} className="shrink-0 gap-2">
              <Mail className="size-4" />
              Send Email
            </Button>
          </div>

          <div className="flex flex-wrap items-end gap-x-8 gap-y-3 text-sm">
            <div>
              <div className="text-xs text-muted-foreground">Lifetime Donated (USD)</div>
              <div className="mt-0.5 text-2xl font-semibold tabular-nums text-foreground">{formatCurrency(lifetime, "USD")}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Last Donation</div>
              <div className="mt-0.5 font-medium text-foreground">{formatDate(lastDonationAt)}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Donor since</div>
              <div className="mt-0.5 font-medium text-foreground">{formatDate(createdAt)}</div>
            </div>
            <div className="flex min-w-0 items-center gap-1.5">
              <Mail className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 truncate text-muted-foreground">{contact}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DonorDetailHeader;
