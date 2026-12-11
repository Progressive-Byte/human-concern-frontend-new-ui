"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const SettingsSectionCard = ({ icon, title, subtitle, children }) => {
  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0">
      <CardHeader className="px-5 py-4">
        <CardTitle className="flex items-center gap-3 text-lg">
          {icon ? (
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
              {icon}
            </span>
          ) : null}
          <span className="min-w-0">{title}</span>
        </CardTitle>
        {subtitle ? <CardDescription>{subtitle}</CardDescription> : null}
      </CardHeader>
      <div className="border-t" />

      <CardContent className="px-5 py-4">{children}</CardContent>
    </Card>
  );
};

export default SettingsSectionCard;
