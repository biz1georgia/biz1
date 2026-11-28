import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import postgres from "postgres";
import { z } from "zod";

const ENV_FILE = resolve(process.cwd(), ".env.local");
const BOOTSTRAP_KEYS = [
  "BOOTSTRAP_ADMIN_EMAIL",
  "BOOTSTRAP_ADMIN_PASSWORD",
  "BOOTSTRAP_ADMIN_NAME",
] as const;

if (existsSync(ENV_FILE)) {
  process.loadEnvFile(ENV_FILE);
}

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "Missing DATABASE_URL in .env.local"),
  BOOTSTRAP_ADMIN_EMAIL: z
    .email("BOOTSTRAP_ADMIN_EMAIL must be a valid email")
    .transform((value) => value.trim().toLowerCase()),
  BOOTSTRAP_ADMIN_PASSWORD: z
    .string()
    .min(8, "BOOTSTRAP_ADMIN_PASSWORD must be at least 8 characters")
    .max(128),
  BOOTSTRAP_ADMIN_NAME: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .optional()
    .default("Platform Admin"),
});

function stripBootstrapVarsFromEnvFile(filePath: string): void {
  if (!existsSync(filePath)) return;

  const content = readFileSync(filePath, "utf8");
  const keyPattern = new RegExp(`^\\s*(${BOOTSTRAP_KEYS.join("|")})=.*$`);
  const cleanedLines = content
    .split(/\r?\n/)
    .filter((line) => !keyPattern.test(line));

  writeFileSync(filePath, `${cleanedLines.join("\n").replace(/\n{3,}/g, "\n\n")}\n`, "utf8");
}

async function main(): Promise<void> {
  const parsed = envSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL,
    BOOTSTRAP_ADMIN_EMAIL: process.env.BOOTSTRAP_ADMIN_EMAIL,
    BOOTSTRAP_ADMIN_PASSWORD: process.env.BOOTSTRAP_ADMIN_PASSWORD,
    BOOTSTRAP_ADMIN_NAME: process.env.BOOTSTRAP_ADMIN_NAME || undefined,
  });

  if (!parsed.success) {
    console.error("[admin:bootstrap] Invalid environment configuration:");
    for (const issue of parsed.error.issues) {
      console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
    }
    process.exit(1);
  }

  const {
    DATABASE_URL,
    BOOTSTRAP_ADMIN_EMAIL: email,
    BOOTSTRAP_ADMIN_PASSWORD: password,
    BOOTSTRAP_ADMIN_NAME: name,
  } = parsed.data;

  const sql = postgres(DATABASE_URL, { prepare: false, max: 1 });

  try {
    const passwordHash = await hashPassword(password);

    const action = await sql.begin(async (tx) => {
      const existingUsers = await tx<{ id: string }[]>`
        SELECT id FROM "user" WHERE lower(email) = ${email} LIMIT 1
      `;

      if (existingUsers.length > 0) {
        const userId = existingUsers[0].id;
        const memberships = await tx<{ is_super_admin: boolean }[]>`
          SELECT is_super_admin
          FROM platform_member
          WHERE user_id = ${userId}
          LIMIT 1
        `;

        if (!memberships[0]?.is_super_admin) {
          throw new Error(
            `User ${email} exists but is not a platform super admin; refusing to promote the account.`
          );
        }

        await tx`
          UPDATE "user"
          SET
            name = ${name},
            email_verified = true,
            updated_at = NOW()
          WHERE id = ${userId}
        `;

        const existingAccounts = await tx<{ id: string }[]>`
          SELECT id FROM "account"
          WHERE user_id = ${userId} AND provider_id = 'credential'
          LIMIT 1
        `;

        if (existingAccounts.length > 0) {
          await tx`
            UPDATE "account"
            SET password = ${passwordHash}, updated_at = NOW()
            WHERE id = ${existingAccounts[0].id}
          `;
        } else {
          const accountId = randomUUID();
          await tx`
            INSERT INTO "account" (id, account_id, provider_id, user_id, password, created_at, updated_at)
            VALUES (${accountId}, ${userId}, 'credential', ${userId}, ${passwordHash}, NOW(), NOW())
          `;
        }

        return "updated";
      }

      const userId = randomUUID();
      const accountId = randomUUID();

      await tx`
        INSERT INTO "user" (id, name, email, email_verified, created_at, updated_at)
        VALUES (${userId}, ${name}, ${email}, true, NOW(), NOW())
      `;

      await tx`
        INSERT INTO "account" (id, account_id, provider_id, user_id, password, created_at, updated_at)
        VALUES (${accountId}, ${userId}, 'credential', ${userId}, ${passwordHash}, NOW(), NOW())
      `;

      await tx`
        INSERT INTO platform_member
          (user_id, is_super_admin, role_id, role_scope, created_at, updated_at)
        VALUES
          (${userId}, true, NULL, 'platform', NOW(), NOW())
      `;

      return "created";
    });

    stripBootstrapVarsFromEnvFile(ENV_FILE);

    console.log(
      `[admin:bootstrap] Platform super admin ${action}: ${email}`
    );
    console.log(
      "[admin:bootstrap] Removed BOOTSTRAP_ADMIN_* credentials from .env.local"
    );
  } finally {
    await sql.end();
  }
}

main().catch((error: unknown) => {
  console.error("[admin:bootstrap] Failed:", error);
  process.exit(1);
});
