import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

function formatLocation(address) {
  const line1 = String(address?.line1 || address?.streetName || "").trim();
  const city = String(address?.city || "").trim();
  const state = String(address?.state || "").trim();
  const postalCode = String(address?.postalCode || "").trim();
  const country = String(address?.country || "").trim();

  const cityLine = [city, state, postalCode].filter(Boolean).join(" ");
  const parts = [line1, cityLine, country].filter(Boolean);
  return parts.length ? parts.join(", ") : "";
}

function ProfileRow({ label, value, bold = false }) {
  return (
    <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <span className="shrink-0 text-sm text-muted-foreground">{label}</span>
      <span className={`break-words text-sm text-foreground sm:text-right ${bold ? "font-semibold" : "font-medium"}`}>{value}</span>
    </div>
  );
}

function SkeletonCard() {
  return (
    <Card className="hc-animate-fade-up gap-0 ring-0">
      <div className="px-5 py-4">
        <Skeleton className="h-5 w-44 rounded-md" />
      </div>
      <div className="space-y-3 px-5 py-4">
        <Skeleton className="h-4 w-full rounded-md" />
        <Skeleton className="h-4 w-4/5 rounded-md" />
        <Skeleton className="h-4 w-3/5 rounded-md" />
        <Skeleton className="h-4 w-2/3 rounded-md" />
      </div>
    </Card>
  );
}

const DonorProfileCard = ({ donor, loading, onEdit }) => {
  const [copied, setCopied] = useState(false);
  if (loading) return <SkeletonCard />;

  const org = String(donor?.organization || "").trim();
  const location = formatLocation(donor?.address);
  const donorId = String(donor?.key || donor?.donorKey || donor?.id || "").trim();
  const shortId = donorId.includes(":") ? donorId.split(":").slice(-1)[0] : donorId;

  const hasMarketingConsent = donor?.marketingConsent === true;

  const copyDonorId = async () => {
    if (!donorId) return;
    try {
      await navigator.clipboard.writeText(donorId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <Card className="hc-animate-fade-up gap-0 ring-0">
      <CardHeader className="px-5 pt-4 pb-1">
        <CardTitle className="text-base">Donor Details</CardTitle>
        <CardAction>
          <Button variant="secondary" size="sm" onClick={onEdit} disabled={!onEdit}>
            Edit
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-0.5 px-5 pt-2 pb-5">
        {org ? <ProfileRow label="Organization" value={org} /> : null}
        <ProfileRow label="Marketing Consent" value={hasMarketingConsent ? "Yes" : "No"} />
        {location ? <ProfileRow label="Address" value={location} /> : null}
        {donorId ? (
          <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <span className="shrink-0 text-sm text-muted-foreground">Donor ID</span>
            <div className="flex min-w-0 items-center justify-start gap-1.5 sm:justify-end">
              <TooltipProvider delay={100}>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <span className="block break-all font-mono text-xs text-foreground sm:max-w-[220px] sm:truncate">
                        {shortId}
                      </span>
                    }
                  />
                  <TooltipContent>{donorId}</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <button
                type="button"
                onClick={copyDonorId}
                aria-label="Copy donor ID"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:size-6"
              >
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              </button>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
};
export default DonorProfileCard;
