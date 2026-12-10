"use client";

import Link from "next/link";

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

  return (
    <section className="hc-animate-fade-up hc-hover-lift rounded-2xl border border-solid border-[#E5E7EB] bg-white p-5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#111827]/10 text-[12px] font-semibold text-[#111827]">
            {loading ? "—" : initials || "—"}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold text-[#111827]">{loading ? "Loading..." : label}</div>
            <div className="mt-1 truncate text-[12px] text-[#6B7280]">{loading ? "—" : email || "—"}</div>
            {!loading && organization ? (
              <div className="mt-1 truncate text-[12px] text-[#6B7280]">{organization}</div>
            ) : null}
          </div>
        </div>

        <div className="text-right text-[12px] text-[#6B7280]">
          {!loading && donorDisplay ? (
            <div>
              Marketing consent:{" "}
              <span className="font-semibold text-[#111827]">{marketingConsent ? "Yes" : "No"}</span>
            </div>
          ) : null}
          {donorKey ? (
            <Link
              href={`/admin/donors/${encodeURIComponent(donorKey)}`}
              className="mt-1 inline-block text-[#111827] underline decoration-[#E5E7EB] underline-offset-2 hover:decoration-[#111827]"
            >
              View Full Profile
            </Link>
          ) : (
            <div className="mt-1">View Full Profile</div>
          )}
        </div>
      </div>
    </section>
  );
}

export default ScheduleDonorCard;