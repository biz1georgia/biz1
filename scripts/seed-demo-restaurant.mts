import { existsSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import postgres from "postgres";
import { DEFAULT_ROLE_TEMPLATES } from "../src/modules/access/role-template-data.mjs";

const seedPath = resolve(
  process.cwd(),
  "src/modules/websites/seed-data/restaurant-demo.json"
);
const {
  businessType: DEMO_RESTAURANT_BUSINESS_TYPE,
  content: DEMO_RESTAURANT_CONTENT,
} = JSON.parse(readFileSync(seedPath, "utf8")) as {
  businessType: {
    id: string;
    name: Record<string, string>;
    description: Record<string, string>;
  };
  content: Record<string, unknown>;
};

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

const databaseUrl = getDatabaseUrl();

async function main(): Promise<void> {
  const sql = postgres(databaseUrl, { prepare: false, max: 1 });

  try {
    const seedResult = await sql.begin(async (tx) => {
      const admins = await tx<{ id: string; email: string }[]>`
        SELECT u.id, u.email
        FROM "user" AS u
        INNER JOIN platform_member AS pm ON pm.user_id = u.id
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

      const existingBusinesses = await tx<
        { id: string; is_template: boolean }[]
      >`
        SELECT id, is_template FROM business WHERE slug = 'demo' LIMIT 1
      `;
      if (existingBusinesses[0] && !existingBusinesses[0].is_template) {
        throw new Error(
          'A non-template business already uses the "demo" slug; refusing to overwrite it.'
        );
      }

      const ownTenants = await tx<{ tenant_id: string }[]>`
        SELECT tenant_id
        FROM tenant_member
        WHERE user_id = ${admin.id} AND is_super_admin = true
        LIMIT 1
      `;

      let tenantId = ownTenants[0]?.tenant_id;
      if (!tenantId) {
        tenantId = randomUUID();
        await tx`
          INSERT INTO tenant
            (id, name, max_businesses, shared_customers_enabled, created_at, updated_at)
          VALUES
            (${tenantId}, 'Platform Demo', 100, false, NOW(), NOW())
        `;
        await tx`
          INSERT INTO tenant_member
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
          INSERT INTO role_permission (role_id, permission, created_at)
          VALUES (${managerRoleId}, ${permission}, NOW())
          ON CONFLICT (role_id, permission) DO NOTHING
        `;
      }

      await tx`
        INSERT INTO business_type (id, name, description, is_active, created_at, updated_at)
        VALUES (
          ${DEMO_RESTAURANT_BUSINESS_TYPE.id},
          ${tx.json(DEMO_RESTAURANT_BUSINESS_TYPE.name)},
          ${tx.json(DEMO_RESTAURANT_BUSINESS_TYPE.description)},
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

      if (existingBusinesses[0]) {
        await tx`
          UPDATE business
          SET
            tenant_id = ${tenantId},
            business_type_id = ${DEMO_RESTAURANT_BUSINESS_TYPE.id},
            is_template = true,
            status = 'published',
            theme_preset = 'restaurant-warm',
            content = ${tx.json(DEMO_RESTAURANT_CONTENT)},
            published_content = ${tx.json(DEMO_RESTAURANT_CONTENT)},
            published_at = NOW(),
            updated_at = NOW()
          WHERE id = ${existingBusinesses[0].id}
        `;
      } else {
        await tx`
          INSERT INTO business
            (id, tenant_id, business_type_id, slug, is_template, status, theme_preset, content, published_content, published_at, created_at, updated_at)
          VALUES (
            ${randomUUID()},
            ${tenantId},
            ${DEMO_RESTAURANT_BUSINESS_TYPE.id},
            'demo',
            true,
            'published',
            'restaurant-warm',
            ${tx.json(DEMO_RESTAURANT_CONTENT)},
            ${tx.json(DEMO_RESTAURANT_CONTENT)},
            NOW(),
            NOW(),
            NOW()
          )
        `;
      }

      const defaultTypeTemplates: Array<{
        kind: string;
        config: Record<string, unknown>;
      }> = [
        {
          kind: "website",
          config: { layout: "viewport-4-sections", themePreset: "restaurant-warm" },
        },
        {
          kind: "ai_assistant",
          config: {
            mode: "demo_context",
            moderation: { maxWarnings: 3, cooldownMinutes: 5 },
          },
        },
        {
          kind: "booking",
          config: {
            defaultGuestOptions: ["2", "3", "4", "6", "8", "10+"],
            defaultTime: "19:00",
          },
        },
      ];

      for (const tpl of defaultTypeTemplates) {
        await tx`
          INSERT INTO business_type_template
            (id, business_type_id, template_kind, default_config, created_at, updated_at)
          VALUES (
            ${randomUUID()},
            ${DEMO_RESTAURANT_BUSINESS_TYPE.id},
            ${tpl.kind},
            ${tx.json(tpl.config)},
            NOW(),
            NOW()
          )
          ON CONFLICT (business_type_id, template_kind) DO UPDATE SET
            default_config = EXCLUDED.default_config,
            updated_at = NOW()
        `;
      }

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
      `[db:seed:demo] Seeded tenant ${seedResult.tenantId} + business_type="restaurant" + business slug="demo" (admin: ${seedResult.adminEmail})`
    );
    console.log("[db:seed:demo] Local URL: http://demo.localhost:3000");
  } finally {
    await sql.end();
  }
}

main().catch((error: unknown) => {
  console.error("[db:seed:demo] Failed:", error);
  process.exit(1);
});
