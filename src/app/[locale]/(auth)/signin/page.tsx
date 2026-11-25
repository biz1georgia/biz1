import { setRequestLocale } from "next-intl/server";
import { isGoogleOAuthConfigured } from "@/modules/auth";
import { SignInForm } from "@/modules/auth/components/SignInForm";

export default async function SignInPage({
  params,
}: PageProps<"/[locale]/signin">) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <SignInForm googleEnabled={isGoogleOAuthConfigured} />;
}
