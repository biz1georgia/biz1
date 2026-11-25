"use client";

import { useState, useTransition } from "react";
import { BriefcaseBusinessIcon, UserIcon } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useRouter } from "@/i18n/navigation";
import { completeOnboardingAction } from "@/modules/auth/actions";
import { authClient } from "@/modules/auth/auth-client";
import {
  DEFAULT_ROLE_BY_USER_TYPE,
  SELECTABLE_USER_TYPES,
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

  const handleValueChange = (value: unknown) => {
    if (
      typeof value === "string" &&
      (SELECTABLE_USER_TYPES as readonly string[]).includes(value)
    ) {
      setSelected(value as SelectableUserType);
    }
  };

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

      <CardContent>
        <RadioGroup
          value={selected}
          onValueChange={handleValueChange}
          className="grid gap-3 sm:grid-cols-2"
        >
          {options.map((option) => {
            const Icon = option.icon;
            const isSelected = selected === option.type;
            const defaultRole = DEFAULT_ROLE_BY_USER_TYPE[option.type];
            const itemId = `onboarding-${option.type}`;

            return (
              <Label
                key={option.type}
                htmlFor={itemId}
                className="block cursor-pointer font-normal"
              >
                <Card
                  size="sm"
                  className={
                    isSelected
                      ? "h-full bg-primary/5 ring-primary"
                      : "h-full hover:bg-muted/40"
                  }
                >
                  <CardContent className="flex h-full flex-col gap-3">
                    <div className="flex w-full items-center justify-between">
                      <div className="flex size-9 items-center justify-center rounded-lg bg-muted text-foreground">
                        <Icon className="size-4" />
                      </div>
                      <RadioGroupItem id={itemId} value={option.type} />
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
                  </CardContent>
                </Card>
              </Label>
            );
          })}
        </RadioGroup>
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
