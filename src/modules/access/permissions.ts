export const permissionCatalog = {
  platform: ["tenant:read", "tenant:manage", "template:manage", "staff:manage"],
  tenant: [
    "business:read",
    "business:create",
    "business:update",
    "business:delete",
    "staff:manage",
  ],
  business: ["website:read", "website:update", "user:read", "staff:manage"],
} as const;

export type PermissionScope = keyof typeof permissionCatalog;
export type Permission =
  (typeof permissionCatalog)[PermissionScope][number];
export type PermissionForScope<Scope extends PermissionScope> =
  (typeof permissionCatalog)[Scope][number];

export function isPermissionForScope(
  scope: PermissionScope,
  permission: string
): boolean {
  return permissionCatalog[scope].some(
    (knownPermission) => knownPermission === permission
  );
}
