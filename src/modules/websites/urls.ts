import type { AppLocale } from "@/i18n/routing";
import { DRAFT_SUBDOMAIN_SUFFIX } from "./constants";

function getRootHostAndProtocol(): { protocol: "http" | "https"; host: string } {
  const raw = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim();
  const host = raw || "localhost:3000";
  const isLocal =
    host === "localhost" ||
    host.startsWith("localhost:") ||
    host.startsWith("127.0.0.1");
  return {
    protocol: isLocal ? "http" : "https",
    host,
  };
}

export function buildSubdomainUrl(slug: string, locale: AppLocale): string {
  const { protocol, host } = getRootHostAndProtocol();
  const localePath = locale === "ka" ? "" : `/${locale}`;
  return `${protocol}://${slug}.${host}${localePath}`;
}

export function buildDraftSubdomainUrl(
  slug: string,
  locale: AppLocale,
  previewToken: string
): string {
  const { protocol, host } = getRootHostAndProtocol();
  const localePath = locale === "ka" ? "" : `/${locale}`;
  const draftHost = `${slug}${DRAFT_SUBDOMAIN_SUFFIX}`;
  return `${protocol}://${draftHost}.${host}${localePath}?preview=${encodeURIComponent(previewToken)}`;
}

export function getDisplayHostSuffix(): string {
  return getRootHostAndProtocol().host;
}
