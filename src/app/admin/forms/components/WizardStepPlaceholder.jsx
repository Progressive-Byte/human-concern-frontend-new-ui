"use client";

import WizardFooterNav from "./WizardFooterNav";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";

const WizardStepPlaceholder = ({ title, description, saving = false, onBack, onNext, nextLabel = "Next" }) => {
  return (
    <div className="space-y-4 md:space-y-6">
      <Card className="hc-animate-fade-up hc-hover-lift gap-0 p-4 md:p-5">
        <div className="mb-2 text-base font-semibold text-foreground">{title}</div>
        <div className="text-[13px] text-muted-foreground">{description}</div>
        <Alert variant="destructive" className="mt-4">
          <AlertDescription>This step UI/API will be implemented next.</AlertDescription>
        </Alert>
      </Card>

      <WizardFooterNav saving={saving} onBack={onBack} onSave={() => undefined} onNext={onNext} nextLabel={nextLabel} />
    </div>
  );
}
export default WizardStepPlaceholder;
