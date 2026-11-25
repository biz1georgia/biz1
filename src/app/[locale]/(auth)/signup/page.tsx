import { setRequestLocale } from "next-intl/server";
import { isGoogleOAuthConfigured } from "@/modules/auth";
import { SignUpForm } from "@/modules/auth/components/SignUpForm";

export default async function SignUpPage({
  params,
}: PageProps<"/[locale]/signup">) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <SignUpForm googleEnabled={isGoogleOAuthConfigured} />;
}
