"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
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
import { usePathname, useRouter } from "@/i18n/navigation";
import {
  businessUserSignInAction,
  businessUserSignUpAction,
} from "../actions";
import {
  businessUserSignInSchema,
  businessUserSignUpSchema,
  type BusinessUserSignInInput,
  type BusinessUserSignUpInput,
} from "../schemas";

interface BusinessLoginFormProps {
  slug: string;
  brandShort: string;
}

type Mode = "signin" | "signup";

export function BusinessLoginForm({ slug, brandShort }: BusinessLoginFormProps) {
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("BusinessAuth");
  const [mode, setMode] = useState<Mode>("signin");
  const dashboardHref = pathname.startsWith(`/s/${slug}/`)
    ? `/s/${slug}/dashboard`
    : "/dashboard";

  const signInForm = useForm<BusinessUserSignInInput>({
    resolver: zodResolver(businessUserSignInSchema),
    defaultValues: { email: "", password: "" },
  });

  const signUpForm = useForm<BusinessUserSignUpInput>({
    resolver: zodResolver(businessUserSignUpSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  });

  const onSignIn = async (values: BusinessUserSignInInput) => {
    const result = await businessUserSignInAction(slug, values);
    if (!result.ok) {
      toast.error(t(`errors.${result.error}`));
      return;
    }
    toast.success(t("signInSuccess"));
    router.push(dashboardHref);
    router.refresh();
  };

  const onSignUp = async (values: BusinessUserSignUpInput) => {
    const result = await businessUserSignUpAction(slug, values);
    if (!result.ok) {
      toast.error(t(`errors.${result.error}`));
      return;
    }
    toast.success(t("signUpSuccess"));
    router.push(dashboardHref);
    router.refresh();
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-xl">
          {mode === "signin" ? t("signInTitle") : t("signUpTitle")}
        </CardTitle>
        <CardDescription>
          {mode === "signin" ? t("signInDescription") : t("signUpDescription")}
        </CardDescription>
      </CardHeader>

      <CardContent>
        {mode === "signin" ? (
          <form
            onSubmit={signInForm.handleSubmit(onSignIn)}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="business-signin-email">{t("emailLabel")}</Label>
              <Input
                id="business-signin-email"
                type="email"
                autoComplete="email"
                placeholder={t("emailPlaceholder")}
                aria-invalid={Boolean(signInForm.formState.errors.email)}
                {...signInForm.register("email")}
              />
              {signInForm.formState.errors.email && (
                <p className="text-xs text-destructive">
                  {t("validation.invalidEmail")}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="business-signin-password">
                {t("passwordLabel")}
              </Label>
              <Input
                id="business-signin-password"
                type="password"
                autoComplete="current-password"
                placeholder={t("passwordPlaceholder")}
                aria-invalid={Boolean(signInForm.formState.errors.password)}
                {...signInForm.register("password")}
              />
              {signInForm.formState.errors.password && (
                <p className="text-xs text-destructive">
                  {t("validation.passwordMin")}
                </p>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={signInForm.formState.isSubmitting}
              className="w-full"
            >
              {signInForm.formState.isSubmitting
                ? t("submitting")
                : t("signInButton")}
            </Button>
          </form>
        ) : (
          <form
            onSubmit={signUpForm.handleSubmit(onSignUp)}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="business-signup-name">{t("nameLabel")}</Label>
              <Input
                id="business-signup-name"
                autoComplete="name"
                placeholder={t("namePlaceholder")}
                aria-invalid={Boolean(signUpForm.formState.errors.name)}
                {...signUpForm.register("name")}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="business-signup-email">{t("emailLabel")}</Label>
              <Input
                id="business-signup-email"
                type="email"
                autoComplete="email"
                placeholder={t("emailPlaceholder")}
                aria-invalid={Boolean(signUpForm.formState.errors.email)}
                {...signUpForm.register("email")}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="business-signup-password">
                {t("passwordLabel")}
              </Label>
              <Input
                id="business-signup-password"
                type="password"
                autoComplete="new-password"
                placeholder={t("passwordPlaceholder")}
                aria-invalid={Boolean(signUpForm.formState.errors.password)}
                {...signUpForm.register("password")}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="business-signup-confirm">
                {t("confirmPasswordLabel")}
              </Label>
              <Input
                id="business-signup-confirm"
                type="password"
                autoComplete="new-password"
                placeholder={t("confirmPasswordPlaceholder")}
                aria-invalid={Boolean(
                  signUpForm.formState.errors.confirmPassword
                )}
                {...signUpForm.register("confirmPassword")}
              />
              {signUpForm.formState.errors.confirmPassword && (
                <p className="text-xs text-destructive">
                  {t("validation.passwordsMismatch")}
                </p>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={signUpForm.formState.isSubmitting}
              className="w-full"
            >
              {signUpForm.formState.isSubmitting
                ? t("submitting")
                : t("signUpButton")}
            </Button>
          </form>
        )}
      </CardContent>

      <CardFooter className="justify-center border-t py-4 text-sm text-muted-foreground">
        <span>
          {mode === "signin" ? t("noAccount") : t("haveAccount")}
        </span>
        <button
          type="button"
          onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
          className="ml-1.5 font-medium text-foreground underline-offset-4 hover:underline"
        >
          {mode === "signin" ? t("signUpButton") : t("signInButton")}
        </button>
        <span className="mx-2 text-border">·</span>
        <span className="font-mono text-xs">{brandShort}</span>
      </CardFooter>
    </Card>
  );
}