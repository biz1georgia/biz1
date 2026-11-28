"use client";

import { useState } from "react";
import { Loader2Icon, Trash2Icon, UserPlusIcon } from "lucide-react";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useRouter } from "@/i18n/navigation";
import { inviteBusinessMemberAction, removeBusinessMemberAction } from "../actions";
import type { BusinessMemberRecord } from "../queries";
import type { TenantUserRole } from "../roles";

interface MembersManagerProps {
  businessId: string;
  members: BusinessMemberRecord[];
}

export function MembersManager({ businessId, members }: MembersManagerProps) {
  const router = useRouter();
  const t = useTranslations("Members");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TenantUserRole>("reviewer");
  const [isInviting, setIsInviting] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const handleInvite = async () => {
    if (!email.trim()) {
      toast.error(t("errors.invalidEmail"));
      return;
    }

    setIsInviting(true);
    const result = await inviteBusinessMemberAction({
      businessId,
      email: email.trim(),
      tenantUserRole: role,
    });
    setIsInviting(false);

    if (!result.ok) {
      toast.error(t(`errors.${result.error}`));
      return;
    }

    setEmail("");
    setRole("reviewer");
    toast.success(t("invited"));
    router.refresh();
  };

  const handleRemove = async (memberId: string) => {
    setRemovingId(memberId);
    const result = await removeBusinessMemberAction(businessId, memberId);
    setRemovingId(null);

    if (!result.ok) {
      toast.error(t(`errors.${result.error}`));
      return;
    }

    toast.success(t("removed"));
    router.refresh();
  };

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="text-lg">{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="member-email">{t("emailLabel")}</Label>
            <Input
              id="member-email"
              type="email"
              placeholder={t("emailPlaceholder")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>{t("roleLabel")}</Label>
            <RadioGroup
              value={role}
              onValueChange={(value) => setRole(value as TenantUserRole)}
              className="grid grid-cols-2 gap-2"
            >
              <Label className="flex items-center gap-2 rounded-md border border-border p-2 font-normal">
                <RadioGroupItem value="admin" />
                <span className="flex flex-col">
                  <span className="text-sm font-medium">{t("roles.admin")}</span>
                  <span className="text-xs text-muted-foreground">
                    {t("roles.adminHint")}
                  </span>
                </span>
              </Label>
              <Label className="flex items-center gap-2 rounded-md border border-border p-2 font-normal">
                <RadioGroupItem value="reviewer" />
                <span className="flex flex-col">
                  <span className="text-sm font-medium">
                    {t("roles.reviewer")}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {t("roles.reviewerHint")}
                  </span>
                </span>
              </Label>
            </RadioGroup>
          </div>

          <Button
            type="button"
            size="sm"
            disabled={isInviting}
            onClick={handleInvite}
            className="gap-1.5 self-start"
          >
            {isInviting ? (
              <Loader2Icon className="size-3.5 animate-spin" />
            ) : (
              <UserPlusIcon className="size-3.5" />
            )}
            <span>{isInviting ? t("inviting") : t("inviteButton")}</span>
          </Button>
        </div>

        {members.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("empty")}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
            {members.map((member) => (
              <li
                key={member.id}
                className="flex items-center justify-between gap-3 p-3"
              >
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium text-foreground">
                    {member.userName}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {member.userEmail}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={member.tenantUserRole === "admin" ? "default" : "secondary"}>
                    {t(`roles.${member.tenantUserRole}`)}
                  </Badge>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={removingId === member.id}
                    onClick={() => handleRemove(member.id)}
                    aria-label={t("removeAria")}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    {removingId === member.id ? (
                      <Loader2Icon className="size-4 animate-spin" />
                    ) : (
                      <Trash2Icon className="size-4" />
                    )}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}