"use client";

import { useEffect, useState } from "react";
import { getAdminCauses, getAdminDesignations } from "@/services/admin";

function toOptions(result) {
  const items = result.status === "fulfilled" ? result.value?.data?.items : null;
  return (Array.isArray(items) ? items : [])
    .map((item) => ({ value: String(item.id || item._id), label: item.name || "—" }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

// The designation and fund lists for a filter. Funds are called causes in the API.
// A list that fails to load (for example, no permission to read it) stays empty.
export function useDesignationFundOptions() {
  const [options, setOptions] = useState({ designationOptions: [], fundOptions: [] });

  useEffect(() => {
    let alive = true;
    Promise.allSettled([
      getAdminDesignations({ page: "1", limit: "200" }),
      getAdminCauses({ page: "1", limit: "200" }),
    ]).then(([designations, causes]) => {
      if (!alive) return;
      setOptions({ designationOptions: toOptions(designations), fundOptions: toOptions(causes) });
    });
    return () => {
      alive = false;
    };
  }, []);

  return options;
}
