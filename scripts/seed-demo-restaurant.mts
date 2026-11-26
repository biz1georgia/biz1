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
        SELECT id FROM website WHERE slug = 'demo' LIMIT 1
      `;

      if (existing.length > 0) {
        await tx`
          UPDATE website
          SET
            owner_id = ${admin.id},
            business_type_id = ${DEMO_RESTAURANT_BUSINESS_TYPE.id},
            is_template = true,
            status = 'published',
            theme_preset = 'restaurant-warm',
            content = ${JSON.stringify(DEMO_RESTAURANT_CONTENT)}::jsonb,
            updated_at = NOW()
          WHERE id = ${existing[0].id}
        `;
      } else {
        const websiteId = generateRandomString(24);
        await tx`
          INSERT INTO website (id, owner_id, business_type_id, slug, is_template, status, theme_preset, content, created_at, updated_at)
          VALUES (
            ${websiteId},
            ${admin.id},
            ${DEMO_RESTAURANT_BUSINESS_TYPE.id},
            'demo',
            true,
            'published',
            'restaurant-warm',
            ${JSON.stringify(DEMO_RESTAURANT_CONTENT)}::jsonb,
            NOW(),
            NOW()
          )
        `;
      }
    });

    console.log(
      `[db:seed:demo] Seeded business_type="restaurant" and website slug="demo" (owner: ${admin.email})`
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
