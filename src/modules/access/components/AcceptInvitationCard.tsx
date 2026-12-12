"use client";

import { useState, useTransition } from "react";
import { ShieldCheckIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import { acceptStaffInvitationAction } from "../staff-actions";
import type { PublicInvitationDetails } from "../staff-types";

interface AcceptInvitationCardProps {
  token: string;
  invitation: PublicInvitationDetails;
  signedInEmail: string | null;
}

export function AcceptInvitationCard({
  token,
  invitation,
  signedInEmail,
}: AcceptInvitationCardProps) {
  const t = useTranslations("Staff");
  const router = useRouter();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isPending, startTransition] = useTransition();

  const isSignedInAsInvitee =
    signedInEmail?.trim().toLowerCase() ===
    invitation.email.trim().toLowerCase();

  const targetSummary =
    invitation.scope === "business" && invitation.businessSlug
      ? invitation.businessSlug
      : invitation.scope === "tenant" && invitation.tenantName
        ? invitation.tenantName
        : t("scopePlatformLabel");

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!invitation.hasExistingAccount) {
      if (name.trim().length < 2) {
        toast.error(t("errors.invalid_name"));
        return;
      }
      if (password.length < 8) {
        toast.error(t("errors.password_too_short"));
        return;
      }
      if (password !== confirmPassword) {
        toast.error(t("errors.passwords_mismatch"));
        return;
      }
    }

    startTransition(async () => {
      const res = await acceptStaffInvitationAction({
        token,
        name: invitation.hasExistingAccount ? undefined : name.trim(),
        password: isSignedInAsInvitee ? undefined : password,
      });

      if (!res.ok) {
        toast.error(
          t(`errors.${res.error}`, { defaultValue: t("errors.generic") })
        );
        return;
      }

      toast.success(t("inviteAcceptedSuccess"));
      router.push(res.data.redirectTo);
      router.refresh();
    });
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <div className="mb-1 flex items-center gap-2">
          <Badge variant="secondary" className="gap-1 text-xs">
            <ShieldCheckIcon className="size-3.5" />
            {invitation.roleName}
          </Badge>
          <Badge variant="outline" className="font-mono text-xs">
            {targetSummary}
          </Badge>
        </div>
        <CardTitle className="text-xl">{t("acceptInviteTitle")}</CardTitle>
        <CardDescription>
          {t("acceptInviteDescription", {
            inviter: invitation.inviterName,
            target: targetSummary,
            role: invitation.roleName,
          })}
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>{t("emailLabel")}</Label>
            <Input value={invitation.email} disabled readOnly />
          </div>

          {!invitation.hasExistingAccount && (
            <>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="invite-name">{t("fullNameLabel")}</Label>
                <Input
                  id="invite-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("fullNamePlaceholder")}
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="invite-password">{t("newPasswordLabel")}</Label>
                <Input
                  id="invite-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="invite-confirm">
                  {t("confirmNewPasswordLabel")}
                </Label>
                <Input
                  id="invite-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </div>
            </>
          )}

          {invitation.hasExistingAccount && !isSignedInAsInvitee && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="invite-existing-pass">
                {t("existingAccountPasswordLabel")}
              </Label>
              <Input
                id="invite-existing-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <p className="text-xs text-muted-foreground">
                {t("existingAccountPasswordHint")}
              </p>
            </div>
          )}

          <Button type="submit" disabled={isPending} className="w-full">
            {t("acceptInviteButton")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
