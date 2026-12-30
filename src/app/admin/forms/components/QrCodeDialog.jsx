"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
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
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

// A printed code can get dirty or folded, so it keeps extra data (level Q) and a full white edge.
const QR_OPTIONS = { errorCorrectionLevel: "Q", margin: 4 };
const PNG_SIZE = 1200;

/** "Friday Prayer!" -> "friday-prayer". Letters of every language are kept. */
function toEventKey(name) {
  return String(name || "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

function buildQrUrl(formUrl, eventKey) {
  const url = new URL(formUrl);
  url.searchParams.set("utm_source", "qr");
  url.searchParams.set("utm_medium", "offline");
  if (eventKey) url.searchParams.set("utm_campaign", eventKey);
  return url.toString();
}

function downloadFile(href, filename) {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/** QR code of one form's public link, to download for an event. */
const QrCodeDialog = ({ formUrl, formName, slug, onClose }) => {
  const toast = useToast();
  const [eventName, setEventName] = useState("");
  const [svg, setSvg] = useState("");

  const eventKey = toEventKey(eventName);
  const qrUrl = buildQrUrl(formUrl, eventKey);
  const filename = ["qr", slug, eventKey].filter(Boolean).join("-");

  useEffect(() => {
    let alive = true;
    QRCode.toString(qrUrl, { ...QR_OPTIONS, type: "svg" })
      .then((text) => alive && setSvg(text))
      .catch(() => alive && setSvg(""));
    return () => {
      alive = false;
    };
  }, [qrUrl]);

  async function downloadPng() {
    try {
      downloadFile(await QRCode.toDataURL(qrUrl, { ...QR_OPTIONS, width: PNG_SIZE }), `${filename}.png`);
    } catch {
      toast.error("Could not create the image.");
    }
  }

  function downloadSvg() {
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    downloadFile(url, `${filename}.svg`);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <Dialog open onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="max-h-[calc(100vh-32px)] overflow-y-auto sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>QR Code</DialogTitle>
          <DialogDescription>People scan this with their phone to open the form.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-2">
          {svg ? (
            <img
              src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
              alt={`QR code for ${formName}`}
              width={220}
              height={220}
              className="rounded-lg border bg-white"
            />
          ) : (
            <div className="size-[220px] rounded-lg border bg-muted" />
          )}
          <p className="break-all text-center text-xs text-muted-foreground">{formUrl}</p>
        </div>

        <Field>
          <FieldLabel htmlFor="qr-event-name">Event name (optional)</FieldLabel>
          <Input
            id="qr-event-name"
            value={eventName}
            maxLength={60}
            placeholder="Friday prayer"
            onChange={(e) => setEventName(e.target.value)}
          />
          <FieldDescription>
            {eventKey
              ? `Reports show these donations as "${eventKey}".`
              : "Use a different name for each event to see how much each one collects."}
          </FieldDescription>
        </Field>

        <Alert>
          <AlertDescription>
            Scan the code with your phone before you print it. Printed codes stop working if you change the
            form&apos;s link, move it to draft, or change the website address.
          </AlertDescription>
        </Alert>

        <DialogFooter>
          <Button type="button" variant="outline" disabled={!svg} onClick={downloadSvg}>Download SVG</Button>
          <Button type="button" disabled={!svg} onClick={downloadPng}>Download PNG</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default QrCodeDialog;
