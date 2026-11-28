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
import { useRouter } from "@/i18n/navigation";
import { createWorkspaceAction } from "@/modules/auth/actions";
import { authClient } from "@/modules/auth/auth-client";
import {
  createWorkspaceSchema,
  type CreateWorkspaceInput,
} from "@/modules/auth/schemas";

export function OnboardingForm() {
  const router = useRouter();
  const t = useTranslations("Onboarding");
  const tAuth = useTranslations("Auth");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateWorkspaceInput>({
    resolver: zodResolver(createWorkspaceSchema),
    defaultValues: { name: "" },
  });

  const onSubmit = async (values: CreateWorkspaceInput) => {
    const result = await createWorkspaceAction(values);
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
  };

  return (
    <Card className="w-full max-w-xl">
      <CardHeader className="gap-2">
        <CardTitle className="text-xl">{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit(onSubmit)}>
        <CardContent className="flex flex-col gap-2">
          <Label htmlFor="workspace-name">{t("nameLabel")}</Label>
          <Input
            id="workspace-name"
            autoComplete="organization"
            maxLength={60}
            aria-invalid={Boolean(errors.name)}
            placeholder={t("namePlaceholder")}
            {...register("name")}
          />
          {errors.name && (
            <p className="text-xs text-destructive">{t("nameValidation")}</p>
          )}
        </CardContent>

        <CardFooter className="border-t py-4">
          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting}
            className="w-full"
          >
            {isSubmitting ? t("saving") : t("continueButton")}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
