import { Progress } from "@/components/ui/progress";

const ProgressBar = ({ value = 0, className = "", trackClassName = "", fillClassName = "" }) => {
  const safe = Number.isFinite(Number(value)) ? Number(value) : 0;
  const percent = Math.max(0, Math.min(100, safe));

  return (
    <Progress
      value={percent}
      className={className}
      trackClassName={`h-1.5 ${trackClassName}`.trim()}
      indicatorClassName={fillClassName}
    />
  );
}
export default ProgressBar;
