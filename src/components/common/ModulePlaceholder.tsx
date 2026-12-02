import { Link } from "@tanstack/react-router";
import { CheckCircle2, Construction } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "./PageHeader";
import { PhaseBadge } from "./PhaseBadge";
import { useI18n } from "@/lib/i18n";
import { navByPath, type NavPath } from "@/lib/nav";
import { useDemoStore } from "@/lib/store";

export function ModulePlaceholder({ path }: { path: NavPath }) {
  const { t, lang } = useI18n();
  const { metrics } = useDemoStore();
  const item = navByPath(path);
  const snapshot = [
    { k: t("kpi.totalUsers"), v: metrics.totalUsers },
    { k: t("kpi.pendingKyc"), v: metrics.pendingKyc },
    { k: t("kpi.tasks"), v: metrics.tasks },
    { k: t("kpi.kycIncremental"), v: metrics.kycIncremental },
  ];
  return (
    <div>
      <PageHeader title={t(item.key)} badge={<PhaseBadge phase={item.phase} className="bg-accent text-accent-foreground" />} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-accent-foreground"><Construction className="h-5 w-5" /></div>
              <div>
                <h2 className="font-semibold">{t("ph.title")}</h2>
                <p className="text-sm text-muted-foreground">{t("ph.desc")}</p>
              </div>
            </div>
            <ul className="mt-5 space-y-2.5">
              {item.plan[lang].map((p) => (
                <li key={p} className="flex items-start gap-2 text-sm"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{p}</li>
              ))}
            </ul>
            <Button asChild variant="outline" className="mt-6"><Link to="/">{t("ph.back")}</Link></Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <h3 className="text-sm font-medium text-muted-foreground">{t("ph.liveData")}</h3>
            <dl className="mt-4 space-y-3">
              {snapshot.map((s) => (
                <div key={s.k} className="flex items-center justify-between border-b pb-2 text-sm last:border-0">
                  <dt className="text-muted-foreground">{s.k}</dt><dd className="font-semibold">{s.v.toLocaleString()}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
