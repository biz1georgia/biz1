export type StaffScope = "platform" | "tenant" | "business";

export interface PlatformStaffRow {
  userId: string;
  name: string;
  email: string;
  isSuperAdmin: boolean;
  roleId: string | null;
  roleName: string | null;
  mustChangePassword: boolean;
  createdAt: string;
}

export interface TenantStaffRow {
  tenantId: string;
  userId: string;
  name: string;
  email: string;
  isSuperAdmin: boolean;
  roleId: string | null;
  roleName: string | null;
  businessScope: "all" | "selected";
  selectedBusinessIds: string[];
  mustChangePassword: boolean;
  createdAt: string;
}

export interface BusinessStaffRow {
  businessId: string;
  businessSlug: string;
  userId: string;
  name: string;
  email: string;
  roleId: string;
  roleName: string;
  mustChangePassword: boolean;
  createdAt: string;
}

export interface BusinessCustomerRow {
  id: string;
  businessId: string;
  userId: string;
  name: string;
  email: string;
  status: "active" | "blocked";
  roleId: string | null;
  roleName: string | null;
  createdAt: string;
}

export interface PendingInvitationRow {
  id: string;
  email: string;
  scope: StaffScope;
  tenantId: string | null;
  businessId: string | null;
  businessSlug: string | null;
  roleId: string;
  roleName: string;
  businessScope: "all" | "selected";
  selectedBusinessIds: string[];
  inviterName: string;
  expiresAt: string;
  createdAt: string;
}

export interface StaffRoleOption {
  id: string;
  key: string;
  name: string;
  scope: string;
  businessId: string | null;
}

export interface StaffBusinessOption {
  id: string;
  slug: string;
  status: "draft" | "published";
}

export interface PublicInvitationDetails {
  id: string;
  email: string;
  scope: StaffScope;
  tenantName: string | null;
  businessSlug: string | null;
  roleName: string;
  inviterName: string;
  hasExistingAccount: boolean;
  expiresAt: string;
}
