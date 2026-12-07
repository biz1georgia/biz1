import "server-only";

import { randomUUID } from "node:crypto";
import type { Database } from "@/db";
import { role, rolePermission } from "@/db/schema/access";
import { DEFAULT_ROLE_TEMPLATES } from "./role-template-data.mjs";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

export type DefaultRoleTarget =
  | { scope: "tenant"; tenantId: string }
  | { scope: "business"; businessId: string };

export async function createDefaultRoles(
  tx: Transaction,
  target: DefaultRoleTarget
): Promise<string> {
  const templates =
    target.scope === "tenant"
      ? [DEFAULT_ROLE_TEMPLATES.tenant.manager]
      : [
          DEFAULT_ROLE_TEMPLATES.business.manager,
          DEFAULT_ROLE_TEMPLATES.business.customer,
        ];

  let managerRoleId: string | null = null;

  for (const template of templates) {
    const [createdRole] = await tx
      .insert(role)
      .values({
        id: randomUUID(),
        scope: target.scope,
        tenantId: target.scope === "tenant" ? target.tenantId : null,
        businessId: target.scope === "business" ? target.businessId : null,
        key: template.key,
        name: template.name,
      })
      .returning({ id: role.id });

    if (!createdRole) {
      throw new Error(`Failed to create the default ${template.key} role.`);
    }

    if (template.key === "manager") {
      managerRoleId = createdRole.id;
    }

    if (template.permissions.length > 0) {
      await tx.insert(rolePermission).values(
        template.permissions.map((permission) => ({
          roleId: createdRole.id,
          scopeKey: target.scope,
          permission,
        }))
      );
    }
  }

  if (!managerRoleId) {
    throw new Error("Failed to create the default manager role.");
  }

  return managerRoleId;
}
