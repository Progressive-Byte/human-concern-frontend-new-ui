"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const TABS = [
  { key: "languages", label: "Languages" },
  { key: "content", label: "Content" },
  { key: "geo", label: "Geo Detection" },
];

const TranslationTabs = ({ value, onChange }) => {
  return (
    <Tabs value={value} onValueChange={onChange} className="hc-animate-fade-up w-full overflow-x-auto">
      <TabsList className="w-max">
        {TABS.map((tab) => (
          <TabsTrigger key={tab.key} value={tab.key}>
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
};

export default TranslationTabs;
