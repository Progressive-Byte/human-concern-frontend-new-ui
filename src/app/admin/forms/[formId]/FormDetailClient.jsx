"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { getAdminFormById, getAdminFormReview, getAdminFormSimple } from "@/services/admin";
import StatusPill from "../components/StatusPill";
import SimpleFormPageClient from "../simple/new/SimpleFormPageClient";
import WizardPageClient from "../new/WizardPageClient";
import ProgressBar from "@/app/admin/components/ProgressBar";
import AdminTabBar from "@/app/admin/components/AdminTabBar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { ChevronLeft } from "lucide-react";

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "edit", label: "Edit" },
];

const SECTION_KEYS = {
  simple: ["basics", "goalsDates", "causes"],
  complex: ["basics", "goalsDates", "causes", "objectives", "addons", "media"],
};

function readMeta(res) {
  const body = res?.data?.item || res?.data?.data || res?.data || {};
  return body?.form && typeof body.form === "object" ? body.form : body;
}

function readBody(res) {
  return res?.data?.data || res?.data || {};
}

const FormDetailClient = () => {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

  const formId = String(params?.formId || "");
  const campaignId = searchParams.get("campaignId") || "";
  const formKindParam = searchParams.get("formKind") || "";
  const initialTab = searchParams.get("tab") === "edit" ? "edit" : "overview";

  const [tab, setTab] = useState(initialTab);
  const [meta, setMeta] = useState(null);
  const [simple, setSimple] = useState(null);
  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!formId) return;
    let alive = true;
    setLoading(true);
    setError("");

    (async () => {
      try {
        const res = await getAdminFormById(formId);
        if (!alive) return;
        const form = readMeta(res);
        setMeta(form);

        const kind = String(form?.formKind || formKindParam || "").toLowerCase();
        if (kind === "simple") {
          const simpleRes = await getAdminFormSimple(formId);
          if (alive) setSimple(readBody(simpleRes));
        } else {
          const reviewRes = await getAdminFormReview(formId);
          if (alive) setReview(readBody(reviewRes));
        }
      } catch (e) {
        if (alive) setError(e?.message || "Failed to load this form.");
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [formId, formKindParam]);

  const rawKind = String(meta?.formKind || formKindParam || "").toLowerCase();
  const formKind = rawKind === "simple" ? "simple" : "complex";

  const displayName =
    simple?.content?.displayName ||
    review?.form?.basics?.public?.displayName ||
    meta?.name ||
    "Form";

  const sectionsCompleted =
    meta?.sectionsCompleted ||
    review?.sectionsCompleted ||
    review?.form?.sectionsCompleted ||
    {};

  const keys = SECTION_KEYS[formKind];
  const done = keys.filter((key) => Boolean(sectionsCompleted?.[key])).length;
  const completion = Math.round((done / keys.length) * 100);

  return (
    <main className="min-w-0 space-y-6 p-4 md:p-6">
      <div className="min-w-0">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/admin/forms")}
          className="mb-3 gap-2"
        >
          <ChevronLeft />
          Back
        </Button>

        <div className="flex flex-wrap items-center gap-3">
          <h1 className="truncate text-2xl font-semibold leading-tight text-foreground">{displayName}</h1>
          {meta?.status ? <StatusPill status={meta.status} /> : null}
          <Badge variant="secondary">{formKind === "simple" ? "Simple" : "Complex"}</Badge>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">Form ID: {formId}</p>
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Tabs value={tab} onValueChange={setTab} className="w-full">
        <AdminTabBar ariaLabel="Form sections" value={tab} onChange={setTab} items={TABS} />

        <TabsContent value="overview" className="space-y-6 pt-2">
          <Card>
            <CardHeader>
              <CardTitle>Form details</CardTitle>
            </CardHeader>

            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  <Skeleton className="h-5 w-1/3 rounded" />
                  <Skeleton className="h-5 w-1/2 rounded" />
                  <Skeleton className="h-12 rounded-lg" />
                </div>
              ) : (
                <div className="space-y-5">
                  <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-medium text-muted-foreground">Type</dt>
                      <dd className="mt-1 font-medium">{formKind === "simple" ? "Simple" : "Complex"}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-muted-foreground">Form ID</dt>
                      <dd className="mt-1 break-all font-medium">{formId}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-muted-foreground">Campaign</dt>
                      <dd className="mt-1 font-medium">
                        {campaignId ? (
                          <Link
                            href={`/admin/campaigns/${campaignId}`}
                            className="text-foreground underline-offset-4 hover:underline"
                          >
                            {campaignId}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-muted-foreground">Sections completed</dt>
                      <dd className="mt-1 font-medium">
                        {done} of {keys.length}
                      </dd>
                    </div>
                  </dl>

                  <div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Completion</span>
                      <span className="font-medium text-foreground">{completion}%</span>
                    </div>
                    <ProgressBar value={completion} className="mt-1.5" />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="edit" className="pt-2">
          {tab === "edit" ? (
            <Suspense
              fallback={
                <div className="space-y-3">
                  <Skeleton className="h-10 w-full max-w-md rounded-lg" />
                  <Skeleton className="h-64 w-full rounded-xl" />
                </div>
              }
            >
              {formKind === "simple" ? (
                <SimpleFormPageClient />
              ) : (
                <WizardPageClient basePath={`/admin/forms/${formId}`} />
              )}
            </Suspense>
          ) : null}
        </TabsContent>
      </Tabs>
    </main>
  );
};

export default FormDetailClient;
