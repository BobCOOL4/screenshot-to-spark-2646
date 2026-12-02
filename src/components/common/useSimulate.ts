import { useCallback } from "react";
import { toast } from "sonner";
import type { EngineAction } from "@/lib/engine";
import { applyAction } from "@/lib/engine";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";

/** Dispatch a business event and show unified success / failure / blocked feedback from its audit result. */
export function useSimulate() {
  const { state, dispatch } = useDemoStore();
  const { t, tr } = useI18n();
  return useCallback((a: EngineAction) => {
    const at = a.at ?? new Date().toISOString();
    const res = applyAction(state, { ...a, at }).audit[0]?.result ?? "success";
    dispatch({ ...a, at });
    const name = tr(`act.${a.type}`);
    if (res === "success") toast.success(`${name} · ${t("common.done")}`);
    else if (res === "blocked") toast.warning(`${name} · ${t("common.blockedOp")}`);
    else toast.error(`${name} · ${t("common.failedOp")}`);
    return res;
  }, [state, dispatch, t, tr]);
}
