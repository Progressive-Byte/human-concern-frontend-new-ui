"use client";

import { useEffect, useState } from "react";
import { getAdminForms } from "@/services/admin";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

/**
 * Shows forms with a similar name while the admin types one. Warning only, it never blocks saving.
 * It keeps its own state, so the lookup cannot trigger the autosave of the form around it.
 */
const SimilarFormsNotice = ({ name = "", currentFormId = "" }) => {
  const [similarForms, setSimilarForms] = useState([]);

  useEffect(() => {
    const term = String(name || "").trim();
    let alive = true;

    const timer = setTimeout(
      async () => {
        if (term.length < 4) {
          if (alive) setSimilarForms([]);
          return;
        }

        try {
          const res = await getAdminForms({ page: "1", limit: "5", q: term });
          if (!alive) return;

          const items = res?.data?.items || res?.data?.data?.items || res?.items || [];
          const currentId = String(currentFormId || "").trim();

          setSimilarForms(
            (Array.isArray(items) ? items : [])
              .filter((f) => String(f?.id || f?._id || "") !== currentId)
              .map((f) => ({
                id: String(f?.id || f?._id || ""),
                name: String(f?.basics?.public?.displayName || f?.name || "Untitled form"),
                campaignId: String(f?.campaignId || f?.campaign?.id || f?.campaign?._id || ""),
                status: String(f?.status || ""),
              }))
              .filter((f) => f.id)
          );
        } catch {
          if (alive) setSimilarForms([]);
        }
      },
      term.length < 4 ? 0 : 400
    );

    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [name, currentFormId]);

  if (!similarForms.length) return null;

  return (
    <Alert className="border-amber-300 bg-amber-50">
      <AlertDescription className="space-y-2 text-amber-900">
        <div className="text-sm font-semibold">A similar form already exists: {similarForms[0].name}</div>
        <p className="text-xs">
          Review it before you continue, so you don&apos;t create a duplicate. This is only a
          suggestion — you can still save this form.
        </p>
        <div className="flex flex-wrap gap-2">
          {similarForms.map((f) => {
            const href = f.campaignId
              ? `/admin/forms/new?step=basics&campaignId=${encodeURIComponent(f.campaignId)}&formId=${encodeURIComponent(f.id)}`
              : "/admin/forms";
            return (
              <Button
                key={f.id}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => window.open(href, "_blank", "noopener,noreferrer")}
              >
                {f.name}
                {f.status ? <span className="text-xs font-medium text-amber-700">({f.status})</span> : null}
              </Button>
            );
          })}
        </div>
      </AlertDescription>
    </Alert>
  );
};

export default SimilarFormsNotice;
