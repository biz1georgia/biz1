"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { LockIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { joinBusinessAction } from "@/modules/access/actions";
import { signIn, signUp } from "@/modules/auth/auth-client";
import {
  signInSchema,
  signUpSchema,
  type SignInInput,
  type SignUpInput,
} from "@/modules/auth/schemas";

interface BookingAuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultName?: string;
  onAuthenticated: () => void;
}

export function BookingAuthDialog({
  open,
  onOpenChange,
  defaultName = "",
  onAuthenticated,
}: BookingAuthDialogProps) {
  const tAuth = useTranslations("Auth");
  const tBiz = useTranslations("BusinessDashboard");
  const tTour = useTranslations("TourSite");
  const [tab, setTab] = useState<"signup" | "signin">("signup");

  const signUpForm = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      name: defaultName,
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const signInForm = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  useEffect(() => {
    if (open && defaultName && !signUpForm.getValues("name")) {
      signUpForm.setValue("name", defaultName);
    }
  }, [open, defaultName, signUpForm]);

  const handleSignUp = async (values: SignUpInput) => {
    const result = await signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
    });

    if (result.error) {
      if (result.error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
        toast.error(tAuth("emailExistsSignIn"));
        signInForm.setValue("email", values.email);
        setTab("signin");
        return;
      }
      toast.error(result.error.message || tAuth("genericError"));
      return;
    }

    const joinResult = await joinBusinessAction();
    if (!joinResult.ok && joinResult.error === "blocked") {
      toast.error(tBiz("joinBlocked"));
      return;
    }

    toast.success(tAuth("signUpSuccess"));
    onOpenChange(false);
    onAuthenticated();
  };

  const handleSignIn = async (values: SignInInput) => {
    const result = await signIn.email({
      email: values.email,
      password: values.password,
    });

    if (result.error) {
      toast.error(result.error.message || tAuth("genericError"));
      return;
    }

    const joinResult = await joinBusinessAction();
    if (!joinResult.ok && joinResult.error === "blocked") {
      toast.error(tBiz("joinBlocked"));
      return;
    }

    toast.success(tAuth("signInSuccess"));
    onOpenChange(false);
    onAuthenticated();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LockIcon className="size-4 text-primary" />
            <span>{tTour("booking.authDialogTitle")}</span>
          </DialogTitle>
          <DialogDescription>
            {tTour("booking.authDialogDescription")}
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as "signup" | "signin")}
          className="flex flex-col gap-4"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="signup">{tAuth("signUpButton")}</TabsTrigger>
            <TabsTrigger value="signin">{tAuth("signInButton")}</TabsTrigger>
          </TabsList>

          <TabsContent value="signup" className="mt-0">
            <form
              onSubmit={signUpForm.handleSubmit(handleSignUp)}
              className="flex flex-col gap-3.5"
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="booking-auth-signup-name">
                  {tAuth("nameLabel")}
                </Label>
                <Input
                  id="booking-auth-signup-name"
                  autoComplete="name"
                  placeholder={tAuth("namePlaceholder")}
                  aria-invalid={Boolean(signUpForm.formState.errors.name)}
                  {...signUpForm.register("name")}
                />
                {signUpForm.formState.errors.name && (
                  <p className="text-xs text-destructive">
                    {tAuth("validation.nameMin")}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="booking-auth-signup-email">
                  {tAuth("emailLabel")}
                </Label>
                <Input
                  id="booking-auth-signup-email"
                  type="email"
                  autoComplete="email"
                  placeholder={tAuth("emailPlaceholder")}
                  aria-invalid={Boolean(signUpForm.formState.errors.email)}
                  {...signUpForm.register("email")}
                />
                {signUpForm.formState.errors.email && (
                  <p className="text-xs text-destructive">
                    {tAuth("validation.invalidEmail")}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="booking-auth-signup-password">
                  {tAuth("passwordLabel")}
                </Label>
                <Input
                  id="booking-auth-signup-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder={tAuth("passwordPlaceholder")}
                  aria-invalid={Boolean(signUpForm.formState.errors.password)}
                  {...signUpForm.register("password")}
                />
                {signUpForm.formState.errors.password && (
                  <p className="text-xs text-destructive">
                    {tAuth("validation.passwordMin")}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="booking-auth-signup-confirm">
                  {tAuth("confirmPasswordLabel")}
                </Label>
                <Input
                  id="booking-auth-signup-confirm"
                  type="password"
                  autoComplete="new-password"
                  placeholder={tAuth("confirmPasswordPlaceholder")}
                  aria-invalid={Boolean(
                    signUpForm.formState.errors.confirmPassword
                  )}
                  {...signUpForm.register("confirmPassword")}
                />
                {signUpForm.formState.errors.confirmPassword && (
                  <p className="text-xs text-destructive">
                    {signUpForm.formState.errors.confirmPassword.message ===
                    "passwords_mismatch"
                      ? tAuth("validation.passwordsMismatch")
                      : tAuth("validation.passwordMin")}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={signUpForm.formState.isSubmitting}
                className="mt-1 w-full"
              >
                {signUpForm.formState.isSubmitting
                  ? tAuth("submitting")
                  : tTour("booking.authSignUpAndBook")}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="signin" className="mt-0">
            <form
              onSubmit={signInForm.handleSubmit(handleSignIn)}
              className="flex flex-col gap-3.5"
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="booking-auth-signin-email">
                  {tAuth("emailLabel")}
                </Label>
                <Input
                  id="booking-auth-signin-email"
                  type="email"
                  autoComplete="email"
                  placeholder={tAuth("emailPlaceholder")}
                  aria-invalid={Boolean(signInForm.formState.errors.email)}
                  {...signInForm.register("email")}
                />
                {signInForm.formState.errors.email && (
                  <p className="text-xs text-destructive">
                    {tAuth("validation.invalidEmail")}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="booking-auth-signin-password">
                  {tAuth("passwordLabel")}
                </Label>
                <Input
                  id="booking-auth-signin-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder={tAuth("passwordPlaceholder")}
                  aria-invalid={Boolean(signInForm.formState.errors.password)}
                  {...signInForm.register("password")}
                />
                {signInForm.formState.errors.password && (
                  <p className="text-xs text-destructive">
                    {tAuth("validation.passwordMin")}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={signInForm.formState.isSubmitting}
                className="mt-1 w-full"
              >
                {signInForm.formState.isSubmitting
                  ? tAuth("submitting")
                  : tTour("booking.authSignInAndBook")}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
