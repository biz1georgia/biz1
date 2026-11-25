import { setRequestLocale } from "next-intl/server";
import { ResetPasswordForm } from "@/modules/auth/components/ResetPasswordForm";

export const instant = false;

export default async function ResetPasswordPage({
  params,
  searchParams,
}: PageProps<"/[locale]/reset-password">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const query = await searchParams;
  const token = typeof query.token === "string" ? query.token : undefined;

  return <ResetPasswordForm token={token} />;
}
