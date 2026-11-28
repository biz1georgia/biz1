"use server";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { business, businessCustomer, tenantCustomer } from "@/db/schema";
import { getHostSession } from "./session";

export type JoinBusinessResult =
  | { ok: true }
  | {
      ok: false;
      error:
        | "unauthorized"
        | "business_context_required"
        | "business_not_found"
        | "template_business"
        | "blocked";
    };

export async function joinBusinessAction(): Promise<JoinBusinessResult> {
  const current = await getHostSession();
  if (!current) {
    return { ok: false, error: "unauthorized" };
  }
  if (current.context.type !== "business") {
    return { ok: false, error: "business_context_required" };
  }

  const businessId = current.context.businessId;
  const userId = current.user.id;
  const [targetBusiness] = await db
    .select({
      tenantId: business.tenantId,
      isTemplate: business.isTemplate,
    })
    .from(business)
    .where(eq(business.id, businessId))
    .limit(1);
  if (!targetBusiness) {
    return { ok: false, error: "business_not_found" };
  }
  if (targetBusiness.isTemplate) {
    return { ok: false, error: "template_business" };
  }

  return db.transaction(async (tx) => {
    const tenantCustomerKey = and(
      eq(tenantCustomer.tenantId, targetBusiness.tenantId),
      eq(tenantCustomer.userId, userId)
    );
    const [existingTenantCustomer] = await tx
      .select({ status: tenantCustomer.status })
      .from(tenantCustomer)
      .where(tenantCustomerKey)
      .limit(1)
      .for("update");

    if (existingTenantCustomer?.status === "blocked") {
      return { ok: false, error: "blocked" } as const;
    }

    if (!existingTenantCustomer) {
      await tx
        .insert(tenantCustomer)
        .values({
          tenantId: targetBusiness.tenantId,
          userId,
          status: "active",
        })
        .onConflictDoNothing({
          target: [tenantCustomer.tenantId, tenantCustomer.userId],
        });
    }

    const [currentTenantCustomer] = await tx
      .select({ status: tenantCustomer.status })
      .from(tenantCustomer)
      .where(tenantCustomerKey)
      .limit(1)
      .for("update");
    if (!currentTenantCustomer) {
      throw new Error("Tenant customer membership was not created.");
    }
    if (currentTenantCustomer.status === "blocked") {
      return { ok: false, error: "blocked" } as const;
    }

    const businessCustomerKey = and(
      eq(businessCustomer.businessId, businessId),
      eq(businessCustomer.userId, userId)
    );
    const [existingBusinessCustomer] = await tx
      .select({ status: businessCustomer.status })
      .from(businessCustomer)
      .where(businessCustomerKey)
      .limit(1)
      .for("update");

    if (existingBusinessCustomer?.status === "blocked") {
      return { ok: false, error: "blocked" } as const;
    }

    if (!existingBusinessCustomer) {
      await tx
        .insert(businessCustomer)
        .values({
          id: randomUUID(),
          tenantId: targetBusiness.tenantId,
          businessId,
          userId,
          status: "active",
        })
        .onConflictDoNothing({
          target: [businessCustomer.businessId, businessCustomer.userId],
        });
    }

    const [currentBusinessCustomer] = await tx
      .select({ status: businessCustomer.status })
      .from(businessCustomer)
      .where(businessCustomerKey)
      .limit(1)
      .for("update");
    if (!currentBusinessCustomer) {
      throw new Error("Business customer membership was not created.");
    }
    if (currentBusinessCustomer.status === "blocked") {
      return { ok: false, error: "blocked" } as const;
    }

    return { ok: true } as const;
  });
}
