"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LayoutDashboardIcon, UserIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link, useRouter } from "@/i18n/navigation";
import { updateProfileAction } from "@/modules/auth/actions";
import { authClient } from "@/modules/auth/auth-client";
import {
  hasDashboardAccess,
  type UserRole,
  type UserType,
} from "@/modules/auth/roles";
import {
  updateProfileSchema,
  type UpdateProfileInput,
} from "@/modules/auth/schemas";

interface ProfileFormProps {
  user: {
    name: string;
    email: string;
    image?: string | null;
    userType: UserType;
    role: UserRole;
  };
}

export function ProfileForm({ user }: ProfileFormProps) {
  const router = useRouter();
  const t = useTranslations("Profile");
  const tTypes = useTranslations("UserTypes");
  const tRoles = useTranslations("UserRoles");
  const tAuth = useTranslations("Auth");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { name: user.name },
  });

  const onSubmit = async (values: UpdateProfileInput) => {
    const result = await updateProfileAction(values);
    if (!result.ok) {
      toast.error(tAuth("genericError"));
      return;
    }

    await authClient.getSession({
      fetchOptions: { cache: "no-store" },
    });
    toast.success(t("saved"));
    router.refresh();
  };

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <Card className="md:col-span-1">
        <CardHeader className="items-center text-center">
          <Avatar size="lg" className="size-16">
            {user.image && <AvatarImage src={user.image} alt={user.name} />}
            <AvatarFallback className="text-lg font-semibold">
              {user.name.slice(0, 2).toUpperCase() || (
                <UserIcon className="size-6" />
              )}
            </AvatarFallback>
          </Avatar>
          <CardTitle className="mt-2">{user.name}</CardTitle>
          <CardDescription>{user.email}</CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">{t("userTypeLabel")}</span>
            <Badge variant="secondary">{tTypes(user.userType)}</Badge>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">{t("roleLabel")}</span>
            <Badge variant="outline">{tRoles(user.role)}</Badge>
          </div>
        </CardContent>

        {hasDashboardAccess(user.userType) && (
          <CardFooter className="border-t py-3">
            <Link
              href="/dashboard"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "w-full gap-1.5",
              })}
            >
              <LayoutDashboardIcon className="size-4" />
              <span>{t("goToDashboard")}</span>
            </Link>
          </CardFooter>
        )}
      </Card>

      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle>{t("detailsTitle")}</CardTitle>
          <CardDescription>{t("description")}</CardDescription>
        </CardHeader>

        <CardContent>
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="profile-name">{t("nameLabel")}</Label>
              <Input
                id="profile-name"
                type="text"
                aria-invalid={Boolean(errors.name)}
                {...register("name")}
              />
              {errors.name && (
                <p className="text-xs text-destructive">
                  {tAuth("validation.nameMin")}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="profile-email">{t("emailLabel")}</Label>
              <Input
                id="profile-email"
                type="email"
                value={user.email}
                disabled
              />
            </div>

            <div className="pt-2">
              <Button type="submit" disabled={isSubmitting || !isDirty}>
                {isSubmitting ? t("saving") : t("saveButton")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
