import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireOnboardedUser } from "@/modules/auth";
import { ProfileForm } from "@/modules/auth/components/ProfileForm";

export const instant = false;

async function ProfileContent({ locale }: { locale: string }) {
  const current = await requireOnboardedUser(locale);
  const t = await getTranslations("Profile");

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("description")}
        </p>
      </div>

      <ProfileForm
        user={{
          name: current.user.name,
          email: current.user.email,
          image: current.user.image,
          userType: current.user.userType,
          role: current.user.role,
        }}
      />
    </div>
  );
}

export default async function ProfilePage({
  params,
}: PageProps<"/[locale]/profile">) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <ProfileContent locale={locale} />
    </Suspense>
  );
}
