import type { LocalizedText } from "@/db/schema/websites";

export interface UserScopeRow {
  key: string;
  name: LocalizedText;
  description: LocalizedText;
  isSystem: boolean;
  permissionCount: number;
  roleCount: number;
}

export interface PermissionRow {
  scopeKey: string;
  key: string;
  category: string;
  name: LocalizedText;
  isSystem: boolean;
}

export interface RoleWithPermissions {
  id: string;
  scope: string;
  tenantId: string | null;
  businessId: string | null;
  key: string;
  name: string;
  permissions: string[];
  assignedMemberCount: number;
}

export interface RbacTargetOption {
  id: string;
  label: string;
  sublabel?: string;
}

export interface RoleTargetInput {
  scopeKey: string;
  tenantId?: string | null;
  businessId?: string | null;
}

export function resolveLocalized(
  text: LocalizedText | null | undefined,
  locale: string,
  fallback = ""
): string {
  if (!text) return fallback;
  if (locale === "ka" && text.ka) return text.ka;
  if (locale === "ru" && text.ru) return text.ru;
  return text.en || text.ka || text.ru || fallback;
}
