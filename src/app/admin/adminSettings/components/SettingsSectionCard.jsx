"use client";

import { Card, CardContent } from "@/components/ui/card";

const SettingsSectionCard = ({ icon, title, subtitle, children }) => {
  return (
    <Card className="gap-0 py-0">
      <div className="px-5 py-4">
        <h2 className="flex items-center gap-2 text-base font-medium leading-snug text-foreground">
          {icon ? <span className="text-muted-foreground">{icon}</span> : null}
          <span className="min-w-0">{title}</span>
        </h2>
        {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>

      <CardContent className="border-t px-5 py-4">{children}</CardContent>
    </Card>
  );
};

export default SettingsSectionCard;
