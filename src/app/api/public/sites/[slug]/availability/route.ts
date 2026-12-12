import { and, eq, isNotNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { business } from "@/db/schema";
import { buildPublicTourAvailabilitySnapshot } from "@/modules/ai-assistant/public-availability";
import { isPluginActiveOnSite, listBusinessPlugins } from "@/modules/plugins";
import {
  isTourSiteContent,
  tourSiteContentSchema,
} from "@/modules/tours/schemas";

/**
 * Public, zero-PII live availability JSON snapshot for a published business.
 * Usable by Demo Context server assistant, future LLM API tool calls, or external widgets.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const normalizedSlug = slug.trim().toLowerCase();
  if (!normalizedSlug) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const [target] = await db
    .select({
      id: business.id,
      slug: business.slug,
      businessTypeId: business.businessTypeId,
      publishedContent: business.publishedContent,
    })
    .from(business)
    .where(
      and(
        eq(business.slug, normalizedSlug),
        eq(business.status, "published"),
        isNotNull(business.publishedContent)
      )
    )
    .limit(1);

  if (!target || !target.publishedContent) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const plugins = await listBusinessPlugins(target.id);
  const bookingPlugin = plugins.find((p) => p.pluginKey === "booking");
  const bookingEnabled =
    Boolean(bookingPlugin) && isPluginActiveOnSite(bookingPlugin!, "live");

  if (isTourSiteContent(target.publishedContent)) {
    const parsed = tourSiteContentSchema.safeParse(target.publishedContent);
    if (!parsed.success) {
      return NextResponse.json({ error: "invalid_content" }, { status: 500 });
    }

    const snapshot = await buildPublicTourAvailabilitySnapshot({
      businessId: target.id,
      content: parsed.data,
      bookingEnabled,
    });

    return NextResponse.json(
      {
        slug: target.slug,
        businessTypeId: target.businessTypeId,
        ...snapshot,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      businessId: target.id,
      slug: target.slug,
      businessTypeId: target.businessTypeId,
      bookingEnabled,
      generatedAt: new Date().toISOString(),
      vehicles: [],
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
