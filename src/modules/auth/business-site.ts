import "server-only";

import { headers } from "next/headers";
import { getPublishedWebsiteBySlug } from "@/modules/websites/queries";
import { resolveRequestContext } from "./request-context";

export async function getBusinessAuthSite(slug: string) {
  const [site, requestHeaders] = await Promise.all([
    getPublishedWebsiteBySlug(slug),
    headers(),
  ]);
  if (!site || site.isTemplate) return null;

  const context = await resolveRequestContext(requestHeaders);
  if (context?.type !== "business" || context.businessId !== site.id) {
    return null;
  }

  return site;
}
