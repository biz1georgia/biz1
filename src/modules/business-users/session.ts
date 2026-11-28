import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { db } from "@/db";
import { businessUser, businessUserSession } from "@/db/schema";
import {
  BUSINESS_USER_SESSION_COOKIE,
  BUSINESS_USER_SESSION_TTL_SECONDS,
} from "./roles";

const KEY_LENGTH = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, KEY_LENGTH).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;

  const derived = scryptSync(password, salt, KEY_LENGTH);
  const storedBuffer = Buffer.from(key, "hex");
  if (storedBuffer.length !== derived.length) return false;

  return timingSafeEqual(derived, storedBuffer);
}

function createSessionToken(): string {
  return createHash("sha256")
    .update(randomBytes(32).toString("hex"))
    .digest("hex");
}

export async function createBusinessUserSession(
  businessUserId: string
): Promise<void> {
  const token = createSessionToken();
  const expiresAt = new Date(
    Date.now() + BUSINESS_USER_SESSION_TTL_SECONDS * 1000
  );

  await db.insert(businessUserSession).values({
    id: randomBytes(16).toString("hex"),
    token,
    businessUserId,
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(BUSINESS_USER_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: BUSINESS_USER_SESSION_TTL_SECONDS,
  });
}

export interface BusinessUserSessionViewer {
  id: string;
  businessId: string;
  type: string;
  role: string;
  name: string;
  email: string;
}

export async function getBusinessUserSession(): Promise<BusinessUserSessionViewer | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(BUSINESS_USER_SESSION_COOKIE)?.value;
  if (!token) return null;

  await connection();
  const now = new Date();

  const rows = await db
    .select({
      id: businessUser.id,
      businessId: businessUser.businessId,
      type: businessUser.type,
      role: businessUser.role,
      name: businessUser.name,
      email: businessUser.email,
    })
    .from(businessUserSession)
    .innerJoin(
      businessUser,
      eq(businessUserSession.businessUserId, businessUser.id)
    )
    .where(
      and(
        eq(businessUserSession.token, token),
        gt(businessUserSession.expiresAt, now)
      )
    )
    .limit(1);

  return rows[0] ?? null;
}

export async function destroyBusinessUserSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(BUSINESS_USER_SESSION_COOKIE)?.value;

  if (token) {
    await db
      .delete(businessUserSession)
      .where(eq(businessUserSession.token, token));
  }

  cookieStore.delete(BUSINESS_USER_SESSION_COOKIE);
}