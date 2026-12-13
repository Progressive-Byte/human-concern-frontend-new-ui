"use client";

import { useEffect, useMemo, useRef } from "react";
import { humanizeFormError } from "@/utils/formValidationMessages";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

function collectMessages(value, out) {
  if (!value) return;

  if (typeof value === "string") {
    const text = humanizeFormError(value);
    if (text) out.push(text);
    return;
  }

  if (Array.isArray(value)) {
    for (const item of value) collectMessages(item, out);
    return;
  }

  if (typeof value === "object") {
    for (const item of Object.values(value)) collectMessages(item, out);
  }
}

export default function StepErrorSummary({ errors, topError = "", title = "Please fix these before continuing" }) {
  const boxRef = useRef(null);
  const previousCount = useRef(0);

  const { messages, fieldCount } = useMemo(() => {
    const top = [];
    const fields = [];
    collectMessages(topError, top);
    collectMessages(errors, fields);
    return {
      messages: Array.from(new Set([...top, ...fields])),
      fieldCount: fields.length,
    };
  }, [errors, topError]);

  useEffect(() => {
    if (messages.length > 0 && previousCount.current === 0) {
      boxRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    }
    previousCount.current = messages.length;
  }, [messages.length]);

  if (!messages.length) return null;

  const visible = messages.slice(0, 6);
  const heading = fieldCount > 0 ? title : "There was a problem";

  return (
    <div ref={boxRef}>
      <Alert variant="destructive" aria-live="polite">
        <AlertTitle>{heading} ({messages.length})</AlertTitle>
        <AlertDescription>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {visible.map((message, index) => (
              <li key={`${index}-${message}`}>{message}</li>
            ))}
          </ul>
          {messages.length > visible.length ? (
            <p className="mt-1 text-xs font-medium">
              …and {messages.length - visible.length} more.
            </p>
          ) : null}
        </AlertDescription>
      </Alert>
    </div>
  );
}
