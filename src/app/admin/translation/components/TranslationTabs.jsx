"use client";

import AdminTabBar from "@/app/admin/components/AdminTabBar";

const TABS = [
  { key: "languages", label: "Languages" },
  { key: "content", label: "Content" },
  { key: "geo", label: "Geo Detection" },
];

const TranslationTabs = ({ value, onChange }) => {
  return (
    <AdminTabBar
      ariaLabel="Translation sections"
      value={value}
      onChange={onChange}
      items={TABS.map((tab) => ({ value: tab.key, label: tab.label }))}
    />
  );
};

export default TranslationTabs;
