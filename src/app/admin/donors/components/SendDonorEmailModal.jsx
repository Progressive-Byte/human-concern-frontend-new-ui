"use client";

import { useEffect, useMemo, useState } from "react";
import { sendAdminDonorEmail } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const SendDonorEmailModal = ({ open, donor, onClose, onSent }) => {
  const toast = useToast();
  const donorLabel = useMemo(() => String(donor?.name || donor?.email || "Donor"), [donor]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!open) return;
    setLoading(false);
    setError("");
    setSubject("");
    setMessage("");
  }, [open]);

  async function handleSend(e) {
    e.preventDefault();
    setError("");

    const donorKey = String(donor?.key || "").trim();
    if (!donorKey) {
      setError("Missing donor key.");
      return;
    }

    const s = String(subject || "").trim();
    const m = String(message || "").trim();

    if (!s) {
      setError("Subject is required.");
      return;
    }
    if (!m) {
      setError("Message is required.");
      return;
    }

    setLoading(true);
    try {
      await sendAdminDonorEmail(donorKey, { subject: s, message: m });
      toast.success("Email sent");
      onSent?.();
    } catch (e2) {
      const msg = e2?.message || "Email send failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose?.(); }}>
      <DialogContent className="max-h-[calc(100vh-32px)] overflow-y-auto sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Send Email</DialogTitle>
          <DialogDescription>To: {donorLabel}</DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <form onSubmit={handleSend} className="space-y-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="donor-email-subject">Subject</FieldLabel>
              <Input
                id="donor-email-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Thank you for your support"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="donor-email-message">Message</FieldLabel>
              <Textarea
                id="donor-email-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="min-h-[140px]"
                placeholder="Write your message..."
              />
            </Field>
          </FieldGroup>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Sending..." : "Send Email"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default SendDonorEmailModal;
