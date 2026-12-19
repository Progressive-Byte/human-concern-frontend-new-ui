"use client";

import { Calendar, ChevronLeft, Mail } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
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

function formatDate(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return "—";
  }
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

const DonorDetailHeader = ({ donor, loading, onSendEmail, onBack }) => {
  const backButton = onBack ? (
    <div>
      <Button variant="outline" onClick={onBack} className="shrink-0 gap-1">
        <ChevronLeft />
        Back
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
  const createdAt = donor?.createdAt || null;
  const emailOrPhone = email || phone || "—";

  return (
    <div className="space-y-4">
      {backButton}
      <Card className="hc-animate-fade-up">
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <Avatar className="size-16">
              <AvatarFallback className="text-xl font-semibold text-foreground">{initialsFrom(name)}</AvatarFallback>
            </Avatar>

            <div className="min-w-0">
              <h2 className="truncate text-2xl font-semibold tracking-tight text-foreground">{name}</h2>

              <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <Mail className="size-4 shrink-0" />
                  <span className="truncate">{emailOrPhone}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="size-4 shrink-0" />
                  <span>
                    Member since <span className="font-medium text-foreground">{formatDate(createdAt)}</span>
                  </span>
                </span>
                <DonorStatusPill status={donor?.status} />
              </div>
            </div>
          </div>

          <Button variant="outline" onClick={() => onSendEmail?.()} className="gap-2 md:self-center">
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
