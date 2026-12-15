import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function SecurityCard({ onChangePassword }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Security</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="divide-y">
          <div className="flex items-center justify-between py-4">
            <div className="min-w-0 pr-4">
              <p className="text-sm font-medium text-foreground">Password</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Update your account password</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={onChangePassword}>
              Change Password
            </Button>
          </div>

          <div className="flex items-center justify-between py-4">
            <div className="min-w-0 pr-4">
              <p className="text-sm font-medium text-foreground">Two-Factor Authentication</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Add an extra layer of security</p>
            </div>
            <Button type="button" variant="outline" size="sm">
              Enable
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
