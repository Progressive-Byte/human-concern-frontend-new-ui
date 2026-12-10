"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const items = [
  { key: "general", label: "General" },
  { key: "exchange-rates", label: "Exchange Rates" },
  { key: "payment", label: "Payment" },
  { key: "email", label: "Email" },
  { key: "notifications", label: "Notifications" },
  { key: "security", label: "Security" },
  { key: "branding", label: "Branding" },
  { key: "homepage", label: "Homepage" },
  { key: "translation", label: "Translation" },
];

const SettingsTabs = ({ value, onChange }) => {
  const active = String(value || "general").toLowerCase();

  return (
    <Tabs value={active} onValueChange={onChange} className="hc-animate-fade-up w-full overflow-x-auto">
      <TabsList className="w-max">
        {items.map((t) => (
          <TabsTrigger key={t.key} value={t.key}>
            {t.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
};

export default SettingsTabs;
