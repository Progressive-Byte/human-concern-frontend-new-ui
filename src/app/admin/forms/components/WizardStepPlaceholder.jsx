"use client";

import WizardFooterNav from "./WizardFooterNav";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const WizardStepPlaceholder = ({ title, description, saving = false, onBack, onNext, nextLabel = "Next" }) => {
  return (
    <div className="space-y-4 md:space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertDescription>This step UI/API will be implemented next.</AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      <WizardFooterNav saving={saving} onBack={onBack} onSave={() => undefined} onNext={onNext} nextLabel={nextLabel} />
    </div>
  );
}
export default WizardStepPlaceholder;
