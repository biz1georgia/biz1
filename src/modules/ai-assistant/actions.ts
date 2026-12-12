"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { business } from "@/db/schema";
import type { AppLocale } from "@/i18n/routing";
import { isPluginActiveOnSite, listBusinessPlugins } from "@/modules/plugins";
import {
  isTourSiteContent,
  tourSiteContentSchema,
} from "@/modules/tours/schemas";
import { restaurantContentSchema } from "@/modules/websites/schemas";
import {
  generateContextReply,
  generateTourContextReply,
} from "./context-reply";
import { buildPublicTourAvailabilitySnapshot } from "./public-availability";

const askAssistantSchema = z.object({
  businessId: z.string().min(1),
  locale: z.enum(["ka", "en", "ru"]),
  message: z.string().trim().min(1).max(400),
  isDraftPreview: z.boolean().optional(),
});

export type AssistantActionResult =
  | { ok: true; data: { reply: string; mode: "demo_context" } }
  | { ok: false; error: string };

export async function askBusinessAssistantAction(input: {
  businessId: string;
  locale: AppLocale;
  message: string;
  isDraftPreview?: boolean;
}): Promise<AssistantActionResult> {
  const parsed = askAssistantSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const [target] = await db
    .select({
      id: business.id,
      status: business.status,
      content: business.content,
      publishedContent: business.publishedContent,
    })
    .from(business)
    .where(eq(business.id, parsed.data.businessId))
    .limit(1);

  if (!target) {
    return { ok: false, error: "not_found" };
  }

  const mode = parsed.data.isDraftPreview ? "draft" : "live";
  const plugins = await listBusinessPlugins(target.id);
  const aiPlugin = plugins.find((p) => p.pluginKey === "ai_assistant");
  if (!aiPlugin || !isPluginActiveOnSite(aiPlugin, mode)) {
    return { ok: false, error: "plugin_disabled" };
  }

  const bookingPlugin = plugins.find((p) => p.pluginKey === "booking");
  const bookingEnabled =
    Boolean(bookingPlugin) && isPluginActiveOnSite(bookingPlugin!, mode);

  const rawContent =
    mode === "draft" ? target.content : target.publishedContent;

  if (isTourSiteContent(rawContent)) {
    const tourParsed = tourSiteContentSchema.safeParse(rawContent);
    if (!tourParsed.success) {
      return { ok: false, error: "invalid_content" };
    }
    const availabilitySnapshot = await buildPublicTourAvailabilitySnapshot({
      businessId: target.id,
      content: tourParsed.data,
      bookingEnabled,
      isDraftPreview: parsed.data.isDraftPreview,
    });
    const { reply } = generateTourContextReply(
      tourParsed.data,
      parsed.data.locale,
      parsed.data.message,
      availabilitySnapshot
    );
    return {
      ok: true,
      data: { reply, mode: "demo_context" },
    };
  }

  const contentParsed = restaurantContentSchema.safeParse(rawContent);
  if (!contentParsed.success) {
    return { ok: false, error: "invalid_content" };
  }

  const { reply } = generateContextReply(
    contentParsed.data,
    parsed.data.locale,
    parsed.data.message
  );

  return {
    ok: true,
    data: {
      reply,
      mode: "demo_context",
    },
  };
}
