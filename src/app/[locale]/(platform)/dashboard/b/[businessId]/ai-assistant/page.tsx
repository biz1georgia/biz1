import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getTenantAccess } from "@/modules/access/access";
import { requireAuth } from "@/modules/auth";
import { listBusinessPlugins } from "@/modules/plugins";
import { PluginManagementCard } from "@/modules/plugins/components/PluginManagementCard";

export const instant = false;

async function BusinessAiAssistantContent({
  locale,
  businessId,
}: {
  locale: string;
  businessId: string;
}) {
  await requireAuth(locale);
  const access = await getTenantAccess("business:update", { businessId });
  if (!access) {
    notFound();
  }

  const [plugins, t] = await Promise.all([
    listBusinessPlugins(businessId),
    getTranslations({ locale, namespace: "Plugins" }),
  ]);
  const aiPlugin = plugins.find((p) => p.pluginKey === "ai_assistant")!;

  return (
    <div className="flex flex-col gap-6">
      <PluginManagementCard
        businessId={businessId}
        plugin={aiPlugin}
        title={t("aiAssistantTitle")}
        description={t("aiAssistantDescription")}
      />
    </div>
  );
}

export default async function BusinessAiAssistantPage({
  params,
}: {
  params: Promise<{ locale: string; businessId: string }>;
}) {
  const { locale, businessId } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <BusinessAiAssistantContent locale={locale} businessId={businessId} />
    </Suspense>
  );
}
