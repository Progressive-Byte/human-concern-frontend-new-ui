import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function AccountCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Account</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-4 rounded-lg border border-[#EA3335]/15 bg-[#EA3335]/5 px-4 py-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#EA3335]">Deactivate Account</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Temporarily archive your account and all data</p>
          </div>
          <Button type="button" className="shrink-0">
            Contact Support
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
