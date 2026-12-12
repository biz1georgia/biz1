"use client";

import { useState, useTransition } from "react";
import { CheckIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { reviewPluginTrialRequestAction } from "../actions";
import type { AdminTrialRequestItem } from "../queries";

interface TrialRequestsManagerProps {
  initialRequests: AdminTrialRequestItem[];
}

export function TrialRequestsManager({
  initialRequests,
}: TrialRequestsManagerProps) {
  const t = useTranslations("AdminTenants");
  const [requests, setRequests] =
    useState<AdminTrialRequestItem[]>(initialRequests);
  const [isPending, startTransition] = useTransition();

  const handleReview = (
    requestId: string,
    decision: "approved" | "rejected"
  ) => {
    startTransition(async () => {
      const result = await reviewPluginTrialRequestAction({
        requestId,
        decision,
      });

      if (!result.ok) {
        toast.error(
          result.error === "trial_quota_exceeded"
            ? t("trialQuotaExceededError")
            : t("settingsSaveError")
        );
        return;
      }

      setRequests((prev) =>
        prev.map((item) =>
          item.id === requestId
            ? { ...item, status: result.data.status }
            : item
        )
      );
      toast.success(
        decision === "approved"
          ? t("trialApprovedToast")
          : t("trialRejectedToast")
      );
    });
  };

  if (requests.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          {t("trialRequestsEmpty")}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {requests.map((req) => (
        <Card key={req.id} size="sm">
          <CardContent className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/dashboard/p/tenants/${req.tenantId}/b/${req.businessId}`}
                  className="font-medium text-foreground hover:underline"
                >
                  {req.tenantName} /{" "}
                  <span className="font-mono">{req.businessSlug}</span>
                </Link>
                <Badge variant="secondary" className="text-[11px]">
                  {t(`moduleNames.${req.pluginKey}`)}
                </Badge>
                <Badge
                  variant={
                    req.status === "approved"
                      ? "default"
                      : req.status === "rejected"
                        ? "destructive"
                        : "outline"
                  }
                  className="text-[11px]"
                >
                  {t(`trialStatus.${req.status}`)}
                </Badge>
              </div>
              {req.requesterEmail && (
                <p className="text-xs text-muted-foreground">
                  {req.requesterName} · {req.requesterEmail}
                </p>
              )}
              <p className="text-sm text-foreground">{req.reason}</p>
            </div>

            {req.status === "pending" && (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="xs"
                  disabled={isPending}
                  onClick={() => handleReview(req.id, "approved")}
                  className="gap-1"
                >
                  <CheckIcon className="size-3.5" />
                  <span>{t("approveTrialButton")}</span>
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={isPending}
                  onClick={() => handleReview(req.id, "rejected")}
                  className="gap-1 text-destructive"
                >
                  <XIcon className="size-3.5" />
                  <span>{t("rejectTrialButton")}</span>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
