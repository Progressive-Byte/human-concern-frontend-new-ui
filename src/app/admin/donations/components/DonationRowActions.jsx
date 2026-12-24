"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { sendTransactionReceipt } from "@/services/admin";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

async function copyText(value) {
  const text = String(value || "");
  if (!text) return false;
  if (navigator?.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  return false;
}

const DonationRowActions = ({ donation }) => {
  const toast = useToast();
  const router = useRouter();
  const [sending, setSending] = useState(false);

  const id = String(donation?.id || "");
  const donationId = String(donation?.donationId || "");
  const donorEmail = String(donation?.donor?.email || "");
  const status = String(donation?.status || donation?.statusLabel || "").toLowerCase();
  const isCompleted = status === "succeeded" || status === "completed";

  async function handleSendReceipt() {
    if (sending) return;
    setSending(true);
    try {
      const res = await sendTransactionReceipt({ donationId, transactionId: id });
      const sentTo = String(res?.data?.email || donorEmail || "");
      toast.success(sentTo ? `Receipt sent to ${sentTo}` : "Receipt sent");
    } catch (e) {
      toast.error(e?.message || "Failed to send receipt");
    } finally {
      setSending(false);
    }
  }

  function handleViewBreakdown() {
    if (id) router.push(`/admin/donations/${encodeURIComponent(id)}`);
  }

  async function handleCopyId() {
    try {
      const ok = await copyText(id);
      if (!ok) throw new Error("Copy not supported");
      toast.success("Transaction ID copied");
    } catch {
      toast.error("Failed to copy");
    }
  }

  async function handleCopyEmail() {
    try {
      const ok = await copyText(donorEmail);
      if (!ok) throw new Error("Copy not supported");
      toast.success("Donor email copied");
    } catch {
      toast.error("Failed to copy");
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Transaction actions"
        className={buttonVariants({
          variant: "ghost",
          size: "icon",
          className: "size-9 text-muted-foreground sm:size-8",
        })}
      >
        <MoreHorizontal />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem disabled={!id} onClick={handleViewBreakdown}>
          View Breakdown
        </DropdownMenuItem>
        {isCompleted ? (
          <DropdownMenuItem disabled={!donationId || sending} onClick={handleSendReceipt}>
            {sending ? "Sending…" : "Send receipt"}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem disabled={!id} onClick={handleCopyId}>
          Copy Transaction ID
        </DropdownMenuItem>
        <DropdownMenuItem disabled={!donorEmail} onClick={handleCopyEmail}>
          Copy Donor Email
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default DonationRowActions;
