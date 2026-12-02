import { useState, type ReactNode } from "react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

/** Second-confirmation dialog. `destructive` styles it for delete; `confirmWord` requires typing a word. */
export function ConfirmDialog({ trigger, title, description, confirmLabel, destructive, confirmWord, onConfirm }: {
  trigger: ReactNode; title: string; description?: string; confirmLabel?: string; destructive?: boolean; confirmWord?: string; onConfirm: () => void;
}) {
  const { t, tr } = useI18n();
  const [typed, setTyped] = useState("");
  const blocked = !!confirmWord && typed.trim() !== confirmWord;
  return (
    <AlertDialog onOpenChange={() => setTyped("")}>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
        </AlertDialogHeader>
        {confirmWord && (
          <Input aria-label={tr("common.typeToConfirm", { w: confirmWord })} placeholder={tr("common.typeToConfirm", { w: confirmWord })} value={typed} onChange={(e) => setTyped(e.target.value)} />
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
          <AlertDialogAction disabled={blocked} onClick={onConfirm} className={destructive ? buttonVariants({ variant: "destructive" }) : undefined}>
            {confirmLabel ?? t("common.confirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
