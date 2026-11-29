import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { business } from "@/db/schema/websites";
import { parseHost } from "./host";

export type RequestContext =
  | { type: "platform" }
  | { type: "business"; businessId: string };

export function getRootHost(): string | null {
  const rootDomainKey = "NEXT_PUBLIC_ROOT_DOMAIN";
  return process.env[rootDomainKey]?.toLowerCase().trim() || null;
}

export async function resolveRequestContext(
  headers: Headers | null | undefined
): Promise<RequestContext | null> {
  const parsedHost = parseHost(
    headers?.get("host"),
    getRootHost(),
    process.env.NODE_ENV === "development"
  );
  if (!parsedHost) return null;
  if (parsedHost.type === "platform") return parsedHost;

  const [matchedBusiness] = await db
    .select({ id: business.id })
    .from(business)
    .where(
      and(
        eq(business.slug, parsedHost.slug),
        eq(business.status, "published"),
        eq(business.isTemplate, false)
      )
    )
    .limit(1);

  return matchedBusiness
    ? { type: "business", businessId: matchedBusiness.id }
    : null;
}
