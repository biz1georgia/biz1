"use client";

import { useState, useTransition } from "react";
import { KeyRoundIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "@/i18n/navigation";
import { completeFirstPasswordChangeAction } from "../staff-actions";

interface ForceChangePasswordCardProps {
  email: string;
}

export function ForceChangePasswordCard({
  email,
}: ForceChangePasswordCardProps) {
  const t = useTranslations("Staff");
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (newPassword.length < 8) {
      toast.error(t("errors.password_too_short"));
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(t("errors.passwords_mismatch"));
      return;
    }

    startTransition(async () => {
      const res = await completeFirstPasswordChangeAction({
        currentPassword,
        newPassword,
      });

      if (!res.ok) {
        toast.error(
          t(`errors.${res.error}`, { defaultValue: t("errors.generic") })
        );
        return;
      }

      toast.success(t("passwordChangedSuccess"));
      router.push("/dashboard");
      router.refresh();
    });
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <div className="mb-1 flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <KeyRoundIcon className="size-4" />
        </div>
        <CardTitle className="text-xl">
          {t("forcePasswordChangeTitle")}
        </CardTitle>
        <CardDescription>
          {t("forcePasswordChangeDescription", { email })}
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="current-otp-password">
              {t("currentTemporaryPasswordLabel")}
            </Label>
            <Input
              id="current-otp-password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="new-personal-password">
              {t("newPasswordLabel")}
            </Label>
            <Input
              id="new-personal-password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="confirm-personal-password">
              {t("confirmNewPasswordLabel")}
            </Label>
            <Input
              id="confirm-personal-password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              required
            />
          </div>

          <Button type="submit" disabled={isPending} className="w-full">
            {t("updatePasswordButton")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
