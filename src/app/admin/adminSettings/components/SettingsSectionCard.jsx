"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const SettingsSectionCard = ({ icon, title, subtitle, children }) => {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="px-5 py-4">
        <CardTitle className="flex items-center gap-2 text-base font-medium">
          {icon ? <span className="text-muted-foreground">{icon}</span> : null}
          <span className="min-w-0">{title}</span>
        </CardTitle>
        {subtitle ? <CardDescription>{subtitle}</CardDescription> : null}
      </CardHeader>

      <CardContent className="border-t px-5 py-4">{children}</CardContent>
    </Card>
  );
};

export default SettingsSectionCard;
