import type { LocalizedText } from "@/db/schema/websites";

export const permissionCatalog = {
  platform: [
    "tenant:read",
    "tenant:manage",
    "template:manage",
    "role:manage",
    "staff:manage",
  ],
  tenant: [
    "business:read",
    "business:create",
    "business:update",
    "business:delete",
    "role:manage",
    "staff:manage",
  ],
  business: [
    "website:read",
    "website:update",
    "user:read",
    "booking:read",
    "booking:manage",
    "ai_assistant:manage",
    "plugin:manage",
    "role:manage",
    "staff:manage",
    "booking:create",
    "account:read",
  ],
} as const;

export type PermissionScope = keyof typeof permissionCatalog;
export type Permission =
  (typeof permissionCatalog)[PermissionScope][number];
export type PermissionForScope<Scope extends PermissionScope> =
  (typeof permissionCatalog)[Scope][number];

export interface SystemScopeDefinition {
  key: PermissionScope;
  name: LocalizedText;
  description: LocalizedText;
}

export interface SystemPermissionDefinition {
  scopeKey: PermissionScope;
  key: Permission;
  category: string;
  name: LocalizedText;
}

export const SYSTEM_USER_SCOPES: readonly SystemScopeDefinition[] = [
  {
    key: "platform",
    name: { ka: "პლატფორმა", en: "Platform", ru: "Платформа" },
    description: {
      ka: "პლატფორმის ადმინისტრაციული როლები და სისტემური მართვა.",
      en: "Platform administration roles and global system controls.",
      ru: "Административные роли платформы и глобальное управление.",
    },
  },
  {
    key: "tenant",
    name: { ka: "ტენანტი", en: "Tenant", ru: "Тенант" },
    description: {
      ka: "ტენანტის სამუშაო სივრცის როლები და ბიზნესების მართვა.",
      en: "Tenant workspace roles managing one or more businesses.",
      ru: "Роли рабочего пространства тенанта для управления бизнесами.",
    },
  },
  {
    key: "business",
    name: { ka: "ბიზნესი", en: "Business", ru: "Бизнес" },
    description: {
      ka: "კონკრეტული ბიზნესის თანამშრომლებისა და მომხმარებლების როლები.",
      en: "Business-level staff and customer roles for a single storefront.",
      ru: "Роли сотрудников и клиентов конкретного бизнеса.",
    },
  },
];

export const SYSTEM_PERMISSIONS: readonly SystemPermissionDefinition[] = [
  // Platform
  {
    scopeKey: "platform",
    key: "tenant:read",
    category: "tenants",
    name: {
      ka: "ტენანტების ნახვა",
      en: "View tenants",
      ru: "Просмотр тенантов",
    },
  },
  {
    scopeKey: "platform",
    key: "tenant:manage",
    category: "tenants",
    name: {
      ka: "ტენანტების და პარამეტრების მართვა",
      en: "Manage tenants & policies",
      ru: "Управление тенантами и политиками",
    },
  },
  {
    scopeKey: "platform",
    key: "template:manage",
    category: "templates",
    name: {
      ka: "დემო და შაბლონების მართვა",
      en: "Manage demos & templates",
      ru: "Управление демо и шаблонами",
    },
  },
  {
    scopeKey: "platform",
    key: "role:manage",
    category: "access",
    name: {
      ka: "სკოუპების, როლების და უფლებების მართვა",
      en: "Manage scopes, roles & permissions",
      ru: "Управление областями, ролями и правами",
    },
  },
  {
    scopeKey: "platform",
    key: "staff:manage",
    category: "access",
    name: {
      ka: "პლატფორმის პერსონალის მართვა",
      en: "Manage platform staff",
      ru: "Управление персоналом платформы",
    },
  },

  // Tenant
  {
    scopeKey: "tenant",
    key: "business:read",
    category: "businesses",
    name: {
      ka: "ბიზნესების ნახვა",
      en: "View businesses",
      ru: "Просмотр бизнесов",
    },
  },
  {
    scopeKey: "tenant",
    key: "business:create",
    category: "businesses",
    name: {
      ka: "ბიზნესის შექმნა",
      en: "Create businesses",
      ru: "Создание бизнесов",
    },
  },
  {
    scopeKey: "tenant",
    key: "business:update",
    category: "businesses",
    name: {
      ka: "ბიზნესის რედაქტირება",
      en: "Edit businesses",
      ru: "Редактирование бизнесов",
    },
  },
  {
    scopeKey: "tenant",
    key: "business:delete",
    category: "businesses",
    name: {
      ka: "ბიზნესის წაშლა",
      en: "Delete businesses",
      ru: "Удаление бизнесов",
    },
  },
  {
    scopeKey: "tenant",
    key: "role:manage",
    category: "access",
    name: {
      ka: "ტენანტის როლების მართვა",
      en: "Manage tenant roles",
      ru: "Управление ролями тенанта",
    },
  },
  {
    scopeKey: "tenant",
    key: "staff:manage",
    category: "access",
    name: {
      ka: "ტენანტის პერსონალის მართვა",
      en: "Manage tenant staff",
      ru: "Управление персоналом тенанта",
    },
  },

  // Business
  {
    scopeKey: "business",
    key: "website:read",
    category: "website",
    name: {
      ka: "ვებსაიტის ნახვა",
      en: "View website",
      ru: "Просмотр сайта",
    },
  },
  {
    scopeKey: "business",
    key: "website:update",
    category: "website",
    name: {
      ka: "ვებსაიტის რედაქტირება",
      en: "Edit & publish website",
      ru: "Редактирование и публикация сайта",
    },
  },
  {
    scopeKey: "business",
    key: "user:read",
    category: "users",
    name: {
      ka: "მომხმარებლების ნახვა",
      en: "View customers & users",
      ru: "Просмотр пользователей",
    },
  },
  {
    scopeKey: "business",
    key: "booking:read",
    category: "booking",
    name: {
      ka: "ჯავშნების ნახვა",
      en: "View bookings",
      ru: "Просмотр бронирований",
    },
  },
  {
    scopeKey: "business",
    key: "booking:manage",
    category: "booking",
    name: {
      ka: "ჯავშნების მართვა",
      en: "Confirm & cancel bookings",
      ru: "Управление бронированиями",
    },
  },
  {
    scopeKey: "business",
    key: "ai_assistant:manage",
    category: "ai_assistant",
    name: {
      ka: "AI ასისტენტის მართვა",
      en: "Configure AI assistant",
      ru: "Настройка AI-ассистента",
    },
  },
  {
    scopeKey: "business",
    key: "plugin:manage",
    category: "plugins",
    name: {
      ka: "პლაგინების მართვა",
      en: "Manage business plugins",
      ru: "Управление плагинами бизнеса",
    },
  },
  {
    scopeKey: "business",
    key: "role:manage",
    category: "access",
    name: {
      ka: "ბიზნესის როლების მართვა",
      en: "Manage business roles",
      ru: "Управление ролями бизнеса",
    },
  },
  {
    scopeKey: "business",
    key: "staff:manage",
    category: "access",
    name: {
      ka: "თანამშრომლების მართვა",
      en: "Manage business staff",
      ru: "Управление сотрудниками",
    },
  },
  {
    scopeKey: "business",
    key: "booking:create",
    category: "customer",
    name: {
      ka: "ჯავშნის გაკეთება",
      en: "Create own bookings",
      ru: "Создание бронирований",
    },
  },
  {
    scopeKey: "business",
    key: "account:read",
    category: "customer",
    name: {
      ka: "საკუთარი პროფილის ნახვა",
      en: "View own customer profile",
      ru: "Просмотр своего профиля",
    },
  },
];

export function isPermissionForScope(
  scope: PermissionScope,
  permission: string
): boolean {
  return permissionCatalog[scope].some(
    (knownPermission) => knownPermission === permission
  );
}
