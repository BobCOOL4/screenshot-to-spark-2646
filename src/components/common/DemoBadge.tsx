import { FlaskConical } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function DemoBadge() {
  const { t } = useI18n();
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-warning/40 bg-warning-soft px-2 py-0.5 text-xs font-medium text-warning">
      <FlaskConical className="h-3 w-3" /> {t("demo.badge")}
    </span>
  );
}
