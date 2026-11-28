"use client";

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
import { Separator } from "@/components/ui/separator";
import { Link, useRouter } from "@/i18n/navigation";
import { joinBusinessAction } from "@/modules/access/actions";
import { signUp } from "@/modules/auth/auth-client";
import { signUpSchema, type SignUpInput } from "@/modules/auth/schemas";
import { GoogleAuthButton } from "./GoogleAuthButton";

interface SignUpFormProps {
  googleEnabled: boolean;
  businessSlug?: string;
}

export function SignUpForm({
  googleEnabled,
  businessSlug,
}: SignUpFormProps) {
  const router = useRouter();
  const t = useTranslations("Auth");
  const tBusiness = useTranslations("BusinessDashboard");
  const dashboardHref = "/dashboard";
  const showGoogle = googleEnabled && !businessSlug;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  });

  const onSubmit = async (values: SignUpInput) => {
    const result = await signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
    });

    if (result.error) {
      if (result.error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
        toast.error(t("emailExistsSignIn"));
        router.push("/signin");
        return;
      }
      toast.error(result.error.message || t("genericError"));
      return;
    }

    if (businessSlug) {
      const joinResult = await joinBusinessAction();
      if (!joinResult.ok) {
        toast.error(
          joinResult.error === "blocked"
            ? tBusiness("joinBlocked")
            : tBusiness("joinError")
        );
        router.push(dashboardHref);
        router.refresh();
        return;
      }
    }

    toast.success(t("signUpSuccess"));
    router.push(dashboardHref);
    router.refresh();
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-xl">{t("signUpTitle")}</CardTitle>
        <CardDescription>
          {t(
            businessSlug ? "businessSignUpDescription" : "signUpDescription"
          )}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {showGoogle && (
          <>
            <GoogleAuthButton enabled />
            <div className="relative flex items-center gap-3">
              <Separator className="flex-1" />
              <span className="text-xs text-muted-foreground">
                {t("orContinueWithEmail")}
              </span>
              <Separator className="flex-1" />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="signup-name">{t("nameLabel")}</Label>
            <Input
              id="signup-name"
              type="text"
              autoComplete="name"
              placeholder={t("namePlaceholder")}
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-destructive">
                {t("validation.nameMin")}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="signup-email">{t("emailLabel")}</Label>
            <Input
              id="signup-email"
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

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="signup-password">{t("passwordLabel")}</Label>
            <Input
              id="signup-password"
              type="password"
              autoComplete="new-password"
              placeholder={t("passwordPlaceholder")}
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
            />
            {errors.password && (
              <p className="text-xs text-destructive">
                {t("validation.passwordMin")}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="signup-confirm">{t("confirmPasswordLabel")}</Label>
            <Input
              id="signup-confirm"
              type="password"
              autoComplete="new-password"
              placeholder={t("confirmPasswordPlaceholder")}
              aria-invalid={Boolean(errors.confirmPassword)}
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <p className="text-xs text-destructive">
                {errors.confirmPassword.message === "passwords_mismatch"
                  ? t("validation.passwordsMismatch")
                  : t("validation.passwordMin")}
              </p>
            )}
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting}
            className="w-full"
          >
            {isSubmitting ? t("submitting") : t("signUpButton")}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t py-4 text-sm text-muted-foreground">
        <span>{t("haveAccount")}</span>
        <Link
          href="/signin"
          className="ml-1.5 font-medium text-foreground underline-offset-4 hover:underline"
        >
          {t("signInButton")}
        </Link>
      </CardFooter>
    </Card>
  );
}
