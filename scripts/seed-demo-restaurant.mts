import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { generateRandomString } from "better-auth/crypto";
import postgres from "postgres";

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

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("[db:seed:demo] Missing DATABASE_URL in .env.local");
  process.exit(1);
}

async function main(): Promise<void> {
  const sql = postgres(databaseUrl!, { prepare: false, max: 1 });

  try {
    const admins = await sql<{ id: string; email: string }[]>`
      SELECT id, email FROM "user" WHERE user_type = 'platformAdmin' ORDER BY created_at ASC LIMIT 1
    `;

    if (admins.length === 0) {
      console.error(
        "[db:seed:demo] No platformAdmin user found. Run `pnpm admin:bootstrap` first."
      );
      process.exit(1);
    }

    const admin = admins[0];

    await sql.begin(async (tx) => {
      // Ensure systemic tenant exists for platformAdmin templates
      const existingTenants = await tx<{ id: string }[]>`
        SELECT id FROM tenant WHERE owner_id = ${admin.id} LIMIT 1
      `;

      let adminTenantId: string;
      if (existingTenants.length > 0) {
        adminTenantId = existingTenants[0].id;
      } else {
        adminTenantId = generateRandomString(24);
        await tx`
          INSERT INTO tenant (id, owner_id, max_businesses, created_at, updated_at)
          VALUES (${adminTenantId}, ${admin.id}, 100, NOW(), NOW())
        `;
      }

      // Also backfill tenants for any existing tenant-type users
      const ownersWithoutTenant = await tx<{ id: string }[]>`
        SELECT u.id FROM "user" u
        LEFT JOIN tenant t ON t.owner_id = u.id
        WHERE u.user_type = 'tenant' AND t.id IS NULL
      `;
      for (const owner of ownersWithoutTenant) {
        await tx`
          INSERT INTO tenant (id, owner_id, max_businesses, created_at, updated_at)
          VALUES (${generateRandomString(24)}, ${owner.id}, 1, NOW(), NOW())
        `;
      }

      await tx`
        INSERT INTO business_type (id, name, description, is_active, created_at, updated_at)
        VALUES (
          ${DEMO_RESTAURANT_BUSINESS_TYPE.id},
          ${JSON.stringify(DEMO_RESTAURANT_BUSINESS_TYPE.name)}::jsonb,
          ${JSON.stringify(DEMO_RESTAURANT_BUSINESS_TYPE.description)}::jsonb,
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

      const existing = await tx<{ id: string }[]>`
        SELECT id FROM business WHERE slug = 'demo' LIMIT 1
      `;

      if (existing.length > 0) {
        await tx`
          UPDATE business
          SET
            tenant_id = ${adminTenantId},
            business_type_id = ${DEMO_RESTAURANT_BUSINESS_TYPE.id},
            is_template = true,
            status = 'published',
            theme_preset = 'restaurant-warm',
            content = ${JSON.stringify(DEMO_RESTAURANT_CONTENT)}::jsonb,
            published_content = ${JSON.stringify(DEMO_RESTAURANT_CONTENT)}::jsonb,
            published_at = NOW(),
            updated_at = NOW()
          WHERE id = ${existing[0].id}
        `;
      } else {
        const businessId = generateRandomString(24);
        await tx`
          INSERT INTO business (id, tenant_id, business_type_id, slug, is_template, status, theme_preset, content, published_content, published_at, created_at, updated_at)
          VALUES (
            ${businessId},
            ${adminTenantId},
            ${DEMO_RESTAURANT_BUSINESS_TYPE.id},
            'demo',
            true,
            'published',
            'restaurant-warm',
            ${JSON.stringify(DEMO_RESTAURANT_CONTENT)}::jsonb,
            ${JSON.stringify(DEMO_RESTAURANT_CONTENT)}::jsonb,
            NOW(),
            NOW(),
            NOW()
          )
        `;
      }
    });

    console.log(
      `[db:seed:demo] Seeded tenant + business_type="restaurant" + business slug="demo" (admin: ${admin.email})`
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
