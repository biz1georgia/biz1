import { getTranslations, setRequestLocale } from "next-intl/server";

export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("Home");

  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-background text-foreground">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
    </div>
  );
}
