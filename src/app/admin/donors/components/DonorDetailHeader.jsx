"use client";

import { Calendar, ChevronLeft, Mail } from "lucide-react";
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
    <Card className="hc-animate-fade-up">
      <CardContent className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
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
      <Button variant="outline" onClick={onBack} className="shrink-0 gap-1">
        <ChevronLeft />
        Back to Donors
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
      <Card className="hc-animate-fade-up">
        <CardContent className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar className="size-16 shrink-0">
              <AvatarFallback className="text-xl font-semibold text-foreground">{initialsFrom(name)}</AvatarFallback>
            </Avatar>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="min-w-0 truncate text-2xl font-semibold tracking-tight text-foreground">{name}</h2>
                <Badge variant={isRegistered ? "outline" : "secondary"}>
                  {isRegistered ? "Registered" : "Guest"}
                </Badge>
                {isRegistered ? <DonorStatusPill status={donor?.status} /> : null}
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <Mail className="size-4 shrink-0" />
                  <span className="truncate">{contact}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="size-4 shrink-0" />
                  <span>
                    Donor since <span className="font-medium text-foreground">{formatDate(createdAt)}</span>
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 lg:justify-end">
            <div>
              <p className="text-xs text-muted-foreground">Lifetime Donated (USD)</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{formatCurrency(lifetime, "USD")}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Last Donation</p>
              <p className="mt-1 text-sm font-medium text-foreground">{formatDate(lastDonationAt)}</p>
            </div>
            <Button variant="outline" onClick={() => onSendEmail?.()} className="gap-2">
              <Mail className="size-4" />
              Send Email
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DonorDetailHeader;
