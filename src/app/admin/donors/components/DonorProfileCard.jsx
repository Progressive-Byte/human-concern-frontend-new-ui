import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/utils/helpers";
import DonorStatusPill from "./DonorStatusPill";

function formatLocation(address) {
  const line1 = String(address?.line1 || address?.streetName || "").trim();
  const city = String(address?.city || "").trim();
  const state = String(address?.state || "").trim();
  const postalCode = String(address?.postalCode || "").trim();
  const country = String(address?.country || "").trim();

  const cityLine = [city, state, postalCode].filter(Boolean).join(" ");
  const parts = [line1, cityLine, country].filter(Boolean);
  return parts.length ? parts.join(", ") : "—";
}

function ProfileRow({ label, value, bold = false }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <span className="shrink-0 text-sm text-muted-foreground">{label}</span>
      <span className={`text-right text-sm text-foreground ${bold ? "font-semibold" : "font-medium"}`}>{value}</span>
    </div>
  );
}

function SkeletonCard() {
  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0">
      <div className="px-5 py-4">
        <Skeleton className="h-5 w-44 rounded-md" />
      </div>
      <div className="border-t" />
      <div className="space-y-3 px-5 py-4">
        <Skeleton className="h-4 w-full rounded-md" />
        <Skeleton className="h-4 w-4/5 rounded-md" />
        <Skeleton className="h-4 w-3/5 rounded-md" />
        <Skeleton className="h-4 w-2/3 rounded-md" />
      </div>
    </Card>
  );
}

const DonorProfileCard = ({ donor, stats, loading, onEdit }) => {
  if (loading) return <SkeletonCard />;

  const name =
    String(donor?.name || "").trim() || String([donor?.firstName, donor?.lastName].filter(Boolean).join(" ")).trim() || "—";
  const email = String(donor?.email || "").trim() || "—";
  const phone = String(donor?.phone || "").trim() || "—";
  const org = String(donor?.organization || "").trim() || "—";
  const location = formatLocation(donor?.address);
  const country = String(donor?.address?.country || "").trim() || "—";
  const donorId = String(donor?.key || donor?.donorKey || donor?.id || "").trim() || "—";
  const shortId = donorId.includes(":") ? donorId.split(":").slice(-1)[0] : donorId;
  const donorType = String(donor?.type || donor?.donorType || "").toLowerCase();
  const typeLabel = donorType ? donorType.charAt(0).toUpperCase() + donorType.slice(1) : "—";
  const registeredAt = donor?.createdAt ? formatDate(donor.createdAt) : "—";
  const firstDonationAt = stats?.firstDonationAt ? formatDate(stats.firstDonationAt) : "—";
  const lastDonationAt = stats?.lastDonationAt ? formatDate(stats.lastDonationAt) : "—";

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0">
      <CardHeader className="px-5 py-4">
        <CardTitle className="text-lg">Personal Information</CardTitle>
        <CardAction>
          <Button variant="secondary" size="sm" onClick={onEdit} disabled={!onEdit}>
            Edit
          </Button>
        </CardAction>
      </CardHeader>
      <div className="border-t" />

      <CardContent className="divide-y px-5 py-2">
        <ProfileRow label="Full Name" value={name} bold />
        <ProfileRow label="Email Address" value={email} />
        <ProfileRow label="Phone Number" value={phone} />
        <ProfileRow label="Organization" value={org} />
        <ProfileRow label="Marketing Consent" value={donor?.marketingConsent ? "Yes" : "No"} />
        <ProfileRow label="Country" value={country} />
        <ProfileRow label="Address" value={location} />
        <ProfileRow label="Donor Type" value={typeLabel} />
        <ProfileRow label="Donor ID" value={shortId} />
        <ProfileRow label="Registered" value={registeredAt} />
        <ProfileRow label="First Donation" value={firstDonationAt} />
        <ProfileRow label="Last Donation" value={lastDonationAt} />
        <div className="flex items-start justify-between gap-4 py-2.5">
          <span className="text-sm text-muted-foreground">Account Status</span>
          <div className="shrink-0">
            <DonorStatusPill status={donor?.status} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
export default DonorProfileCard;
