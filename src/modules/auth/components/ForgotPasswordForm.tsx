"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { Link } from "@/i18n/navigation";
import { requestPasswordReset } from "@/modules/auth/auth-client";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/modules/auth/schemas";

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const locale = useLocale();
  const t = useTranslations("Auth");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotPasswordInput) => {
    const resetPath =
      locale === "ka" ? "/reset-password" : `/${locale}/reset-password`;
    const redirectTo = `${window.location.origin}${resetPath}`;

    const result = await requestPasswordReset({
      email: values.email,
      redirectTo,
    });

    if (result.error) {
      toast.error(result.error.message || t("genericError"));
      return;
    }

    setSent(true);
    toast.success(t("resetEmailSent"));
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-xl">{t("forgotTitle")}</CardTitle>
        <CardDescription>{t("forgotDescription")}</CardDescription>
      </CardHeader>

      <CardContent>
        {sent ? (
          <p className="rounded-lg border border-border bg-muted/50 p-3 text-sm text-foreground">
            {t("resetEmailSent")}
          </p>
        ) : (
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="forgot-email">{t("emailLabel")}</Label>
              <Input
                id="forgot-email"
                type="email"
                autoComplete="email"
                placeholder={t("emailPlaceholder")}
                aria-invalid={Boolean(errors.email)}
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-destructive">
                  {t("validation.invalidEmail")}
                </p>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting}
              className="w-full"
            >
              {isSubmitting ? t("submitting") : t("sendResetLink")}
            </Button>
          </form>
        )}
      </CardContent>

      <CardFooter className="justify-center border-t py-4 text-sm">
        <Link
          href="/signin"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          {t("backToSignIn")}
        </Link>
      </CardFooter>
    </Card>
  );
}
