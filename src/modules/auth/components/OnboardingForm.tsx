"use client";

import { useState, useTransition } from "react";
import { BriefcaseBusinessIcon, CheckIcon, UserIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useRouter } from "@/i18n/navigation";
import { completeOnboardingAction } from "@/modules/auth/actions";
import { authClient } from "@/modules/auth/auth-client";
import {
  DEFAULT_ROLE_BY_USER_TYPE,
  type SelectableUserType,
} from "@/modules/auth/roles";

export function OnboardingForm() {
  const [selected, setSelected] = useState<SelectableUserType>("businessOwner");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const t = useTranslations("Onboarding");
  const tRoles = useTranslations("UserRoles");
  const tAuth = useTranslations("Auth");

  const options: {
    type: SelectableUserType;
    title: string;
    description: string;
    icon: typeof BriefcaseBusinessIcon;
  }[] = [
    {
      type: "businessOwner",
      title: t("businessOwnerTitle"),
      description: t("businessOwnerDescription"),
      icon: BriefcaseBusinessIcon,
    },
    {
      type: "appUser",
      title: t("appUserTitle"),
      description: t("appUserDescription"),
      icon: UserIcon,
    },
  ];

  const handleContinue = () => {
    startTransition(async () => {
      const result = await completeOnboardingAction({ userType: selected });
      if (!result.ok) {
        toast.error(tAuth("genericError"));
        return;
      }

      await authClient.getSession({
        fetchOptions: { cache: "no-store" },
      });
      toast.success(t("success"));
      router.push(result.data.redirectTo);
      router.refresh();
    });
  };

  return (
    <Card className="w-full max-w-xl">
      <CardHeader className="gap-2">
        <Badge variant="secondary" className="w-fit">
          {t("badge")}
        </Badge>
        <CardTitle className="text-xl">{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>

      <CardContent className="grid gap-3 sm:grid-cols-2">
        {options.map((option) => {
          const Icon = option.icon;
          const isSelected = selected === option.type;
          const defaultRole = DEFAULT_ROLE_BY_USER_TYPE[option.type];

          return (
            <button
              key={option.type}
              type="button"
              onClick={() => setSelected(option.type)}
              aria-pressed={isSelected}
              className={`flex flex-col items-start gap-3 rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                isSelected
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-border bg-card hover:bg-muted/50"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <div className="flex size-9 items-center justify-center rounded-lg bg-muted text-foreground">
                  <Icon className="size-4" />
                </div>
                {isSelected && (
                  <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <CheckIcon className="size-3" />
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <span className="font-medium text-foreground">
                  {option.title}
                </span>
                <span className="text-xs leading-relaxed text-muted-foreground">
                  {option.description}
                </span>
              </div>

              <div className="mt-auto flex items-center gap-1.5 pt-1 text-xs text-muted-foreground">
                <span>{t("defaultRoleLabel")}</span>
                <Badge variant="outline" className="text-[11px]">
                  {tRoles(defaultRole)}
                </Badge>
              </div>
            </button>
          );
        })}
      </CardContent>

      <CardFooter className="border-t py-4">
        <Button
          type="button"
          size="lg"
          disabled={isPending}
          onClick={handleContinue}
          className="w-full"
        >
          {isPending ? t("saving") : t("continueButton")}
        </Button>
      </CardFooter>
    </Card>
  );
}
