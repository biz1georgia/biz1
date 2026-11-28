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
import { signIn } from "@/modules/auth/auth-client";
import { signInSchema, type SignInInput } from "@/modules/auth/schemas";
import { GoogleAuthButton } from "./GoogleAuthButton";

interface SignInFormProps {
  googleEnabled: boolean;
  businessSlug?: string;
  forgotPasswordHref?: string;
}

export function SignInForm({
  googleEnabled,
  businessSlug,
  forgotPasswordHref,
}: SignInFormProps) {
  const router = useRouter();
  const t = useTranslations("Auth");
  const dashboardHref = "/dashboard";
  const showGoogle = googleEnabled && !businessSlug;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: SignInInput) => {
    const result = await signIn.email({
      email: values.email,
      password: values.password,
    });

    if (result.error) {
      toast.error(result.error.message || t("genericError"));
      return;
    }

    toast.success(t("signInSuccess"));
    router.push(dashboardHref);
    router.refresh();
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-xl">{t("signInTitle")}</CardTitle>
        <CardDescription>
          {t(
            businessSlug ? "businessSignInDescription" : "signInDescription"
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
            <Label htmlFor="signin-email">{t("emailLabel")}</Label>
            <Input
              id="signin-email"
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
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="signin-password">{t("passwordLabel")}</Label>
              {forgotPasswordHref ? (
                <a
                  href={forgotPasswordHref}
                  className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  {t("forgotPasswordLink")}
                </a>
              ) : (
                <Link
                  href="/forgot-password"
                  className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  {t("forgotPasswordLink")}
                </Link>
              )}
            </div>
            <Input
              id="signin-password"
              type="password"
              autoComplete="current-password"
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

          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting}
            className="w-full"
          >
            {isSubmitting ? t("submitting") : t("signInButton")}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t py-4 text-sm text-muted-foreground">
        <span>{t("noAccount")}</span>
        <Link
          href="/signup"
          className="ml-1.5 font-medium text-foreground underline-offset-4 hover:underline"
        >
          {t("signUpButton")}
        </Link>
      </CardFooter>
    </Card>
  );
}
