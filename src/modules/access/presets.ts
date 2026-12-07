import type { LocalizedText } from "@/db/schema/websites";
import type { PermissionScope } from "./permissions";

export interface PermissionPreset {
  key: string;
  scopeKey: PermissionScope;
  name: LocalizedText;
  description: LocalizedText;
  permissions: readonly string[];
}

export const PERMISSION_PRESETS: readonly PermissionPreset[] = [
  // Platform presets
  {
    key: "support",
    scopeKey: "platform",
    name: { ka: "მხარდაჭერა", en: "Support", ru: "Поддержка" },
    description: {
      ka: "ტენანტების წაკითხვის უფლება ცვლილებების გარეშე.",
      en: "Read-only access to inspect tenants and businesses.",
      ru: "Доступ только для просмотра тенантов и бизнесов.",
    },
    permissions: ["tenant:read"],
  },
  {
    key: "content_admin",
    scopeKey: "platform",
    name: {
      ka: "კონტენტ ადმინი",
      en: "Content Admin",
      ru: "Контент-админ",
    },
    description: {
      ka: "დემო საიტებისა და შაბლონების მართვა.",
      en: "Manages demo websites and business-type templates.",
      ru: "Управляет демо-сайтами и шаблонами типов бизнеса.",
    },
    permissions: ["tenant:read", "template:manage"],
  },
  {
    key: "operations_admin",
    scopeKey: "platform",
    name: {
      ka: "ოპერაციების ადმინი",
      en: "Operations Admin",
      ru: "Операционный админ",
    },
    description: {
      ka: "ტენანტების, საცდელი მოთხოვნების და შაბლონების სრული მართვა.",
      en: "Full management of tenants, trial requests, and templates.",
      ru: "Полное управление тенантами, запросами и шаблонами.",
    },
    permissions: [
      "tenant:read",
      "tenant:manage",
      "template:manage",
      "role:manage",
    ],
  },

  // Tenant presets
  {
    key: "manager",
    scopeKey: "tenant",
    name: { ka: "მენეჯერი", en: "Manager", ru: "Менеджер" },
    description: {
      ka: "ტენანტის ბიზნესების ნახვა და რედაქტირება.",
      en: "View and edit assigned tenant businesses.",
      ru: "Просмотр и редактирование бизнесов тенанта.",
    },
    permissions: ["business:read", "business:update"],
  },
  {
    key: "analyst",
    scopeKey: "tenant",
    name: { ka: "ანალიტიკოსი", en: "Analyst", ru: "Аналитик" },
    description: {
      ka: "მხოლოდ წაკითხვის წვდომა ტენანტის ბიზნესებზე.",
      en: "Read-only access across tenant businesses.",
      ru: "Доступ только на чтение бизнесов тенанта.",
    },
    permissions: ["business:read"],
  },
  {
    key: "co_admin",
    scopeKey: "tenant",
    name: { ka: "თანაადმინი", en: "Co-Admin", ru: "Со-админ" },
    description: {
      ka: "ბიზნესების, როლებისა და პერსონალის სრული მართვა.",
      en: "Create/edit businesses and manage tenant roles & staff.",
      ru: "Создание/редактирование бизнесов и управление ролями и персоналом.",
    },
    permissions: [
      "business:read",
      "business:create",
      "business:update",
      "role:manage",
      "staff:manage",
    ],
  },

  // Business presets
  {
    key: "manager",
    scopeKey: "business",
    name: { ka: "მენეჯერი", en: "Manager", ru: "Менеджер" },
    description: {
      ka: "ვებსაიტის, ჯავშნების, მომხმარებლების და AI ასისტენტის მართვა.",
      en: "Manages website, bookings, users, and AI assistant.",
      ru: "Управляет сайтом, бронированиями, пользователями и AI-ассистентом.",
    },
    permissions: [
      "website:read",
      "website:update",
      "user:read",
      "booking:read",
      "booking:manage",
      "ai_assistant:manage",
      "plugin:manage",
    ],
  },
  {
    key: "content_editor",
    scopeKey: "business",
    name: {
      ka: "კონტენტ რედაქტორი",
      en: "Content Editor",
      ru: "Редактор контента",
    },
    description: {
      ka: "მხოლოდ ვებსაიტისა და მენიუს რედაქტირება.",
      en: "Edits website copy, menu, and visual content only.",
      ru: "Редактирует только сайт, меню и контент.",
    },
    permissions: ["website:read", "website:update"],
  },
  {
    key: "booking_operator",
    scopeKey: "business",
    name: {
      ka: "ჯავშნების ოპერატორი",
      en: "Booking Operator",
      ru: "Оператор бронирований",
    },
    description: {
      ka: "ჯავშნების დადასტურება, გაუქმება და მომხმარებლების ნახვა.",
      en: "Confirms/cancels bookings and views business customers.",
      ru: "Подтверждает/отменяет бронирования и просматривает клиентов.",
    },
    permissions: ["website:read", "user:read", "booking:read", "booking:manage"],
  },
  {
    key: "customer",
    scopeKey: "business",
    name: { ka: "მომხმარებელი", en: "Customer", ru: "Клиент" },
    description: {
      ka: "სტანდარტული კლიენტის უფლებები (ჯავშნის გაკეთება, პროფილის ნახვა).",
      en: "Standard storefront customer permissions.",
      ru: "Стандартные права клиента бизнеса.",
    },
    permissions: ["booking:create", "account:read"],
  },
];

export function getPresetsForScope(scopeKey: string): readonly PermissionPreset[] {
  return PERMISSION_PRESETS.filter((preset) => preset.scopeKey === scopeKey);
}
