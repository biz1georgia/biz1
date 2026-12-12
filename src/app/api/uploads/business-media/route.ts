import { NextResponse } from "next/server";
import { getBusinessManageAccess } from "@/modules/access/access";
import { processAndUploadBusinessImage } from "@/modules/media/image-processor";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const businessId = String(formData.get("businessId") ?? "").trim();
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

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const image = await processAndUploadBusinessImage({
      businessId,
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

    console.error("[Media][Upload] Failed:", error);
    return NextResponse.json(
      { ok: false, error: "storage_unavailable" },
      { status: 503 }
    );
  }
}
