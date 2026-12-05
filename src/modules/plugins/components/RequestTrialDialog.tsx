"use client";

import { useState, useTransition } from "react";
import { CreditCardIcon, SparklesIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { PluginKey } from "../registry";
import { requestPluginTrialAction } from "../actions";

interface RequestTrialDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  businessId: string;
  pluginKey: PluginKey;
  pluginLabel: string;
}

export function RequestTrialDialog({
  open,
  onOpenChange,
  businessId,
  pluginKey,
  pluginLabel,
}: RequestTrialDialogProps) {
  const t = useTranslations("Plugins");
  const [reason, setReason] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleRequestTrial = (event: React.FormEvent) => {
    event.preventDefault();
    if (reason.trim().length < 5) {
      toast.error(t("trialReasonTooShort"));
      return;
    }

    startTransition(async () => {
      const result = await requestPluginTrialAction({
        businessId,
        pluginKey,
        reason: reason.trim(),
      });

      if (!result.ok) {
        toast.error(
          result.error === "invalid_reason"
            ? t("trialReasonTooShort")
            : t("updateError")
        );
        return;
      }

      toast.success(t("trialRequestedSuccess"));
      setReason("");
      onOpenChange(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mb-1 flex items-center gap-2">
            <Badge variant="outline">{pluginLabel}</Badge>
            <Badge variant="secondary">{t("draftFreeBadge")}</Badge>
          </div>
          <DialogTitle>{t("publishLockedTitle")}</DialogTitle>
          <DialogDescription>{t("publishLockedDescription")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleRequestTrial} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="trial-request-reason">{t("trialReasonLabel")}</Label>
            <Textarea
              id="trial-request-reason"
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t("trialReasonPlaceholder")}
              required
            />
          </div>

          <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled
              className="gap-1.5"
            >
              <CreditCardIcon className="size-3.5" />
              <span>{t("payComingSoon")}</span>
            </Button>

            <Button
              type="submit"
              size="sm"
              disabled={isPending}
              className="gap-1.5"
            >
              <SparklesIcon className="size-3.5" />
              <span>
                {isPending ? t("submittingTrial") : t("requestTrialButton")}
              </span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
