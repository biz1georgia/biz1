import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { business } from "@/db/schema";
import { getBusinessManageAccess } from "@/modules/access/access";
import { processAndUploadBusinessImage } from "@/modules/media/image-processor";
import { MEDIA_PURPOSES, type MediaPurpose } from "@/modules/media/types";

function parsePurpose(raw: string): MediaPurpose {
  return (MEDIA_PURPOSES as readonly string[]).includes(raw)
    ? (raw as MediaPurpose)
    : "gallery";
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const businessId = String(formData.get("businessId") ?? "").trim();
    const purpose = parsePurpose(String(formData.get("purpose") ?? "").trim());
    const entityId = String(formData.get("entityId") ?? "").trim() || undefined;
    const file = formData.get("file");

    if (!businessId || !(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "invalid_upload_payload" },
        { status: 400 }
      );
    }

    const access = await getBusinessManageAccess("business:update", businessId);
    if (!access) {
      return NextResponse.json(
        { ok: false, error: "unauthorized" },
        { status: 403 }
      );
    }

    const [targetBusiness] = await db
      .select({ slug: business.slug })
      .from(business)
      .where(eq(business.id, businessId))
      .limit(1);

    if (!targetBusiness) {
      return NextResponse.json(
        { ok: false, error: "missing_business_id" },
        { status: 404 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const image = await processAndUploadBusinessImage({
      businessSlug: targetBusiness.slug,
      purpose,
      entityId,
      buffer,
    });

    return NextResponse.json({
      ok: true,
      image,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "upload_failed";
    if (
      message === "file_too_large" ||
      message === "unsupported_image_format" ||
      message === "empty_file"
    ) {
      return NextResponse.json({ ok: false, error: message }, { status: 400 });
    }
    if (message === "missing_s3_config") {
      return NextResponse.json({ ok: false, error: message }, { status: 500 });
    }

    console.error("[Media][Upload] Failed:", error);
    return NextResponse.json(
      { ok: false, error: "storage_unavailable" },
      { status: 503 }
    );
  }
}
