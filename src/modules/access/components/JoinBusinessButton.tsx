"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { joinBusinessAction } from "@/modules/access/actions";
import { useRouter } from "@/i18n/navigation";

export function JoinBusinessButton() {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const t = useTranslations("BusinessDashboard");

  const handleJoin = () => {
    startTransition(async () => {
      const result = await joinBusinessAction();
      if (!result.ok) {
        toast.error(
          result.error === "blocked" ? t("joinBlocked") : t("joinError")
        );
        router.refresh();
        return;
      }

      toast.success(t("joinSuccess"));
      router.refresh();
    });
  };

  return (
    <Button type="button" onClick={handleJoin} disabled={isPending}>
      {isPending ? t("joining") : t("joinButton")}
    </Button>
  );
}
