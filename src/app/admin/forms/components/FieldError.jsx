"use client";

import { FieldError as ShadcnFieldError } from "@/components/ui/field";

export default function FieldError({ message = "" }) {
  if (!message) return null;

  return <ShadcnFieldError className="mt-1.5">{message}</ShadcnFieldError>;
}
