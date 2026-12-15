import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";

function PrefRow({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg px-3 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

export function NotificationPrefsCard({ loading, savingPrefs, prefs, setPref, onSave }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Notification Preferences</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          {loading ? (
            Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full rounded-lg" />
            ))
          ) : (
            <>
              <PrefRow
                label="Email Notifications"
                description="Receive important updates via email"
                checked={prefs.emailNotifications}
                onChange={setPref("emailNotifications")}
              />
              <PrefRow
                label="Donation Receipts"
                description="Receive email receipts for every donation"
                checked={prefs.donationReceipts}
                onChange={setPref("donationReceipts")}
              />
              <PrefRow
                label="Campaign Updates"
                description="Get notified about campaign progress and impact"
                checked={prefs.campaignUpdates}
                onChange={setPref("campaignUpdates")}
              />
            </>
          )}
        </div>

        {!loading ? (
          <Button
            type="button"
            disabled={savingPrefs}
            onClick={onSave}
            className="bg-[#EA3335] text-white hover:bg-[#C52B2D]"
          >
            {savingPrefs ? <Loader2 className="animate-spin" /> : <Save />}
            {savingPrefs ? "Saving..." : "Save Preferences"}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
