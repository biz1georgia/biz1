import { createHmac, timingSafeEqual } from "node:crypto";

const PREVIEW_TOKEN_TTL_MS = 30 * 60 * 1000;

interface DraftPreviewPayload {
  businessId: string;
  slug: string;
  userId: string;
  exp: number;
}

function getPreviewSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) {
    throw new Error(
      "[Websites] BETTER_AUTH_SECRET is required to sign draft preview tokens."
    );
  }
  return secret;
}

function signPayload(encodedPayload: string): string {
  return createHmac("sha256", getPreviewSecret())
    .update(encodedPayload)
    .digest("base64url");
}

export function createDraftPreviewToken(input: {
  businessId: string;
  slug: string;
  userId: string;
}): string {
  const payload: DraftPreviewPayload = {
    businessId: input.businessId,
    slug: input.slug,
    userId: input.userId,
    exp: Date.now() + PREVIEW_TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signature = signPayload(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export function verifyDraftPreviewToken(
  token: string,
  expected: { businessId: string; slug: string }
): DraftPreviewPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedPayload, providedSignature] = parts;
  if (!encodedPayload || !providedSignature) return null;

  const expectedSignature = signPayload(encodedPayload);
  const providedBuf = Buffer.from(providedSignature, "utf8");
  const expectedBuf = Buffer.from(expectedSignature, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as Partial<DraftPreviewPayload>;

    if (
      typeof payload.exp !== "number" ||
      payload.exp <= Date.now() ||
      payload.businessId !== expected.businessId ||
      payload.slug !== expected.slug ||
      typeof payload.userId !== "string" ||
      payload.userId.length === 0
    ) {
      return null;
    }
    return {
      businessId: payload.businessId,
      slug: payload.slug,
      userId: payload.userId,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}
