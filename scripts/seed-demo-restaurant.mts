import { existsSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import postgres from "postgres";
import { DEFAULT_ROLE_TEMPLATES } from "../src/modules/access/role-template-data.mjs";

function loadJson<T>(relativePath: string): T {
  return JSON.parse(
    readFileSync(resolve(process.cwd(), relativePath), "utf8")
  ) as T;
}

const { content: DEMO_RESTAURANT_CONTENT } = loadJson<{
  content: Record<string, unknown>;
}>("src/modules/websites/seed-data/restaurant-demo.json");

const COZY_BISTRO_CONTENT = loadJson<Record<string, unknown>>(
  "src/modules/templates/catalog/cafe-bars/cozy-bistro/content.json"
);

const STUDIO_LUXE_CONTENT = loadJson<Record<string, unknown>>(
  "src/modules/templates/catalog/beauty-salons/studio-luxe/content.json"
);

const ALPINE_VOYAGE_CONTENT = loadJson<Record<string, unknown>>(
  "src/modules/templates/catalog/private-tours/alpine-voyage/content.json"
);

const ENV_FILE = resolve(process.cwd(), ".env.local");
if (existsSync(ENV_FILE)) {
  process.loadEnvFile(ENV_FILE);
}

function getDatabaseUrl(): string {
  const value = process.env.DATABASE_URL;
  if (!value) {
    throw new Error("[db:seed:demo] Missing DATABASE_URL in .env.local");
  }
  return value;
}

const CATALOG_TO_SEED = [
  {
    id: "restaurants",
    name: { ka: "რესტორნები", en: "Restaurants", ru: "Рестораны" },
    description: {
      ka: "რესტორნის ვიტრინა, ციფრული QR მენიუ, მაგიდის ჯავშანი და AI ასისტენტი.",
      en: "Restaurant showcase, digital QR menu, table booking, and AI assistant.",
      ru: "Витрина ресторана, цифровое QR-меню, бронирование столиков и AI-ассистент.",
    },
    websiteTemplates: [
      {
        key: "classic-warm",
        demoSlug: "demo",
        name: {
          ka: "კლასიკური თბილი",
          en: "Classic Warm",
          ru: "Классический тёплый",
        },
        themePreset: "restaurant-warm",
        defaultContent: DEMO_RESTAURANT_CONTENT,
      },
    ],
    serviceTemplates: [
      {
        kind: "ai_assistant",
        key: "default",
        name: {
          ka: "რესტორნის AI ასისტენტი",
          en: "Restaurant AI Assistant",
          ru: "AI-ассистент ресторана",
        },
        defaultConfig: {
          mode: "demo_context",
          moderation: { maxWarnings: 3, cooldownMinutes: 5 },
        },
      },
      {
        kind: "booking",
        key: "default",
        name: {
          ka: "მაგიდის დაჯავშნა",
          en: "Table Booking",
          ru: "Бронирование столиков",
        },
        defaultConfig: {
          defaultGuestOptions: ["2", "3", "4", "6", "8", "10+"],
          defaultTime: "19:00",
        },
      },
    ],
  },
  {
    id: "cafe-bars",
    name: { ka: "კაფე-ბარები", en: "Cafe & Bars", ru: "Кафе и бары" },
    description: {
      ka: "კაფესა და ბარის ციფრული მენიუ, ზონების პრეზენტაცია, ჯავშანი და AI ასისტენტი.",
      en: "Cafe & bar digital menu, space showcase, booking, and AI assistant.",
      ru: "Цифровое меню кафе-бара, витрина залов, бронирование и AI-ассистент.",
    },
    websiteTemplates: [
      {
        key: "cozy-bistro",
        demoSlug: "cafe-demo",
        name: {
          ka: "მყუდრო ბისტრო",
          en: "Cozy Bistro",
          ru: "Уютное бистро",
        },
        themePreset: "cafe-bistro",
        defaultContent: COZY_BISTRO_CONTENT,
      },
    ],
    serviceTemplates: [
      {
        kind: "ai_assistant",
        key: "default",
        name: {
          ka: "კაფე-ბარის AI ასისტენტი",
          en: "Cafe & Bar AI Assistant",
          ru: "AI-ассистент кафе-бара",
        },
        defaultConfig: {
          mode: "demo_context",
          moderation: { maxWarnings: 3, cooldownMinutes: 5 },
        },
      },
      {
        kind: "booking",
        key: "default",
        name: {
          ka: "მაგიდის დაჯავშნა",
          en: "Table & Lounge Booking",
          ru: "Бронирование столиков",
        },
        defaultConfig: {
          defaultGuestOptions: ["2", "3", "4", "6", "8+"],
          defaultTime: "20:00",
        },
      },
    ],
  },
  {
    id: "beauty-salons",
    name: {
      ka: "სილამაზის სალონები",
      en: "Beauty Salons",
      ru: "Салоны красоты",
    },
    description: {
      ka: "სილამაზის სალონის ვიტრინა, სერვისების კატალოგი, ონლაინ ჩაწერა და AI ასისტენტი.",
      en: "Beauty salon showcase, services catalog, online booking, and AI assistant.",
      ru: "Витрина салона красоты, каталог услуг, онлайн-запись и AI-ассистент.",
    },
    websiteTemplates: [
      {
        key: "studio-luxe",
        demoSlug: "salon-demo",
        name: {
          ka: "სტუდიო ლუქსი",
          en: "Studio Luxe",
          ru: "Студио Люкс",
        },
        themePreset: "salon-luxe",
        defaultContent: STUDIO_LUXE_CONTENT,
      },
    ],
    serviceTemplates: [
      {
        kind: "ai_assistant",
        key: "default",
        name: {
          ka: "სალონის AI ასისტენტი",
          en: "Salon AI Assistant",
          ru: "AI-ассистент салона",
        },
        defaultConfig: {
          mode: "demo_context",
          moderation: { maxWarnings: 3, cooldownMinutes: 5 },
        },
      },
      {
        kind: "booking",
        key: "default",
        name: {
          ka: "ვიზიტზე ჩაწერა",
          en: "Appointment Booking",
          ru: "Запись на приём",
        },
        defaultConfig: {
          defaultGuestOptions: ["1", "2"],
          defaultTime: "14:00",
        },
      },
    ],
  },
  {
    id: "private-tours",
    name: {
      ka: "ტურისტული ტურები და ტრანსფერი",
      en: "Private Tours & Transfers",
      ru: "Частные туры и трансферы",
    },
    description: {
      ka: "კერძო მძღოლის ავტოპარკი, მანქანისა და მძღოლის დაქირავება, ტურების პაკეტები, ლაივ დაჯავშნა და AI ასისტენტი.",
      en: "Private chauffeur fleet, car + driver charter, guided tour packages, live availability booking, and AI assistant.",
      ru: "Частный автопарк с водителем, аренда авто с водителем, туры по Грузии, живое бронирование и AI-ассистент.",
    },
    websiteTemplates: [
      {
        key: "alpine-voyage",
        demoSlug: "tours-demo",
        name: {
          ka: "ალპური მოგზაურობა",
          en: "Alpine Voyage",
          ru: "Альпийское путешествие",
        },
        themePreset: "tours-alpine",
        defaultContent: ALPINE_VOYAGE_CONTENT,
      },
    ],
    serviceTemplates: [
      {
        kind: "ai_assistant",
        key: "default",
        name: {
          ka: "ტურების AI ასისტენტი",
          en: "Tours & Fleet AI Assistant",
          ru: "AI-ассистент туров и трансферов",
        },
        defaultConfig: {
          mode: "demo_context",
          moderation: { maxWarnings: 3, cooldownMinutes: 5 },
        },
      },
      {
        kind: "booking",
        key: "default",
        name: {
          ka: "ავტოპარკისა და ტურების დაჯავშნა",
          en: "Fleet & Tour Booking",
          ru: "Бронирование авто и туров",
        },
        defaultConfig: {
          modes: ["vehicle_only", "tour_package"],
          defaultTime: "09:00",
        },
      },
    ],
  },
];

const databaseUrl = getDatabaseUrl();

async function main(): Promise<void> {
  const sql = postgres(databaseUrl, { prepare: false, max: 1 });

  try {
    const seedResult = await sql.begin(async (tx) => {
      const admins = await tx<{ id: string; email: string }[]>`
        SELECT u.id, u.email
        FROM "user" AS u
        INNER JOIN platform_staff AS pm ON pm.user_id = u.id
        WHERE pm.is_super_admin = true
        ORDER BY u.created_at ASC
        LIMIT 1
      `;

      const admin = admins[0];
      if (!admin) {
        throw new Error(
          "No platform super admin found. Run `pnpm admin:bootstrap` first."
        );
      }

      const ownTenants = await tx<{ tenant_id: string }[]>`
        SELECT tenant_id
        FROM tenant_staff
        WHERE user_id = ${admin.id} AND is_super_admin = true
        LIMIT 1
      `;

      let tenantId = ownTenants[0]?.tenant_id;
      if (!tenantId) {
        tenantId = randomUUID();
        await tx`
          INSERT INTO tenant
            (id, name, max_draft_demo_businesses, max_trial_businesses, max_paid_businesses, shared_customers_enabled, created_at, updated_at)
          VALUES
            (${tenantId}, 'Platform Demo', 100, 100, 100, false, NOW(), NOW())
        `;
        await tx`
          INSERT INTO tenant_staff
            (tenant_id, user_id, is_super_admin, role_id, business_scope, created_at, updated_at)
          VALUES
            (${tenantId}, ${admin.id}, true, NULL, 'all', NOW(), NOW())
        `;
      }

      const managerTemplate = DEFAULT_ROLE_TEMPLATES.tenant.manager;
      const existingManagerRoles = await tx<{ id: string }[]>`
        SELECT id
        FROM role
        WHERE scope = 'tenant'
          AND tenant_id = ${tenantId}
          AND key = ${managerTemplate.key}
        LIMIT 1
      `;

      let managerRoleId = existingManagerRoles[0]?.id;
      if (!managerRoleId) {
        managerRoleId = randomUUID();
        await tx`
          INSERT INTO role
            (id, scope, tenant_id, business_id, key, name, created_at, updated_at)
          VALUES
            (${managerRoleId}, 'tenant', ${tenantId}, NULL, ${managerTemplate.key}, ${managerTemplate.name}, NOW(), NOW())
        `;
      }
      for (const permission of managerTemplate.permissions) {
        await tx`
          INSERT INTO role_permission (role_id, scope_key, permission)
          VALUES (${managerRoleId}, 'tenant', ${permission})
          ON CONFLICT DO NOTHING
        `;
      }

      // 1. Upsert all catalog business types first
      for (const entry of CATALOG_TO_SEED) {
        await tx`
          INSERT INTO business_type (id, name, description, is_active, created_at, updated_at)
          VALUES (
            ${entry.id},
            ${tx.json(entry.name)},
            ${tx.json(entry.description)},
            true,
            NOW(),
            NOW()
          )
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            description = EXCLUDED.description,
            is_active = true,
            updated_at = NOW()
        `;
      }

      // 2. Safely migrate any legacy singular "restaurant" rows -> "restaurants"
      await tx`
        UPDATE business
        SET business_type_id = 'restaurants', updated_at = NOW()
        WHERE business_type_id = 'restaurant'
      `;
      await tx`
        DELETE FROM business_type_template
        WHERE business_type_id = 'restaurant'
      `;
      await tx`
        DELETE FROM business_type
        WHERE id = 'restaurant'
      `;

      // 3. Seed each business type's dedicated website & service templates
      for (const entry of CATALOG_TO_SEED) {
        for (const tpl of entry.websiteTemplates) {
          const existing = await tx<{ id: string; is_template: boolean }[]>`
            SELECT id, is_template FROM business WHERE slug = ${tpl.demoSlug} LIMIT 1
          `;
          if (existing[0] && !existing[0].is_template) {
            throw new Error(
              `A non-template business already uses the "${tpl.demoSlug}" slug; refusing to overwrite it.`
            );
          }

          if (existing[0]) {
            await tx`
              UPDATE business
              SET
                tenant_id = ${tenantId},
                business_type_id = ${entry.id},
                template_key = ${tpl.key},
                is_template = true,
                status = 'published',
                theme_preset = ${tpl.themePreset},
                content = ${tx.json(tpl.defaultContent)},
                published_content = ${tx.json(tpl.defaultContent)},
                published_at = NOW(),
                updated_at = NOW()
              WHERE id = ${existing[0].id}
            `;
          } else {
            await tx`
              INSERT INTO business
                (id, tenant_id, business_type_id, template_key, slug, is_template, status, theme_preset, content, published_content, published_at, created_at, updated_at)
              VALUES (
                ${randomUUID()},
                ${tenantId},
                ${entry.id},
                ${tpl.key},
                ${tpl.demoSlug},
                true,
                'published',
                ${tpl.themePreset},
                ${tx.json(tpl.defaultContent)},
                ${tx.json(tpl.defaultContent)},
                NOW(),
                NOW(),
                NOW()
              )
            `;
          }

          await tx`
            INSERT INTO business_type_template
              (id, business_type_id, template_kind, template_key, name, default_config, created_at, updated_at)
            VALUES (
              ${randomUUID()},
              ${entry.id},
              'website',
              ${tpl.key},
              ${tx.json(tpl.name)},
              ${tx.json({ layout: "viewport-4-sections", themePreset: tpl.themePreset })},
              NOW(),
              NOW()
            )
            ON CONFLICT (business_type_id, template_kind, template_key) DO UPDATE SET
              name = EXCLUDED.name,
              default_config = EXCLUDED.default_config,
              updated_at = NOW()
          `;
        }

        for (const svc of entry.serviceTemplates) {
          await tx`
            INSERT INTO business_type_template
              (id, business_type_id, template_kind, template_key, name, default_config, created_at, updated_at)
            VALUES (
              ${randomUUID()},
              ${entry.id},
              ${svc.kind},
              ${svc.key},
              ${tx.json(svc.name)},
              ${tx.json(svc.defaultConfig)},
              NOW(),
              NOW()
            )
            ON CONFLICT (business_type_id, template_kind, template_key) DO UPDATE SET
              name = EXCLUDED.name,
              default_config = EXCLUDED.default_config,
              updated_at = NOW()
          `;
        }
      }

      // 4. Backfill all 4 default plugins for every business
      const allBusinesses = await tx<{ id: string }[]>`
        SELECT id FROM business
      `;
      const pluginKeys = ["website", "users", "ai_assistant", "booking"];
      for (const biz of allBusinesses) {
        for (const key of pluginKeys) {
          await tx`
            INSERT INTO business_plugin
              (id, business_id, plugin_key, enabled_in_draft, enabled_in_live, entitlement_status, config, created_at, updated_at)
            VALUES (
              ${randomUUID()},
              ${biz.id},
              ${key},
              true,
              true,
              'free',
              '{}'::jsonb,
              NOW(),
              NOW()
            )
            ON CONFLICT (business_id, plugin_key) DO NOTHING
          `;
        }
      }

      return { adminEmail: admin.email, tenantId };
    });

    console.log(
      `[db:seed:demo] Seeded tenant ${seedResult.tenantId} + business_types=[restaurants, cafe-bars, beauty-salons, private-tours] (admin: ${seedResult.adminEmail})`
    );
    console.log(
      "[db:seed:demo] Demo URLs: http://demo.localhost:3000 | http://cafe-demo.localhost:3000 | http://salon-demo.localhost:3000 | http://tours-demo.localhost:3000"
    );
  } finally {
    await sql.end();
  }
}

main().catch((error: unknown) => {
  console.error("[db:seed:demo] Failed:", error);
  process.exit(1);
});
