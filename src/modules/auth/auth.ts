import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { sendPasswordResetEmail } from "./email";
import {
  DEFAULT_ROLE_BY_USER_TYPE,
  isPlatformAdminEmail,
  type UserRole,
  type UserType,
} from "./roles";

const cookieDomain = process.env.AUTH_COOKIE_DOMAIN?.trim() || undefined;
const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

export const isGoogleOAuthConfigured = Boolean(
  googleClientId && googleClientSecret
);

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  secret: process.env.BETTER_AUTH_SECRET,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    async sendResetPassword({ user, url }) {
      await sendPasswordResetEmail({
        email: user.email,
        name: user.name,
        resetUrl: url,
      });
    },
  },
  ...(isGoogleOAuthConfigured
    ? {
        socialProviders: {
          google: {
            clientId: googleClientId!,
            clientSecret: googleClientSecret!,
          },
        },
      }
    : {}),
  user: {
    additionalFields: {
      userType: {
        type: "string",
        required: false,
        defaultValue: "appUser",
        input: false,
      },
      role: {
        type: "string",
        required: false,
        defaultValue: DEFAULT_ROLE_BY_USER_TYPE.appUser,
        input: false,
      },
      onboardingCompleted: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (newUser) => {
          const email = newUser.email.trim().toLowerCase();
          if (isPlatformAdminEmail(email)) {
            return {
              data: {
                ...newUser,
                email,
                userType: "platformAdmin" satisfies UserType,
                role: DEFAULT_ROLE_BY_USER_TYPE.platformAdmin satisfies UserRole,
                onboardingCompleted: true,
              },
            };
          }

          return {
            data: {
              ...newUser,
              email,
              userType: "appUser" satisfies UserType,
              role: DEFAULT_ROLE_BY_USER_TYPE.appUser satisfies UserRole,
              onboardingCompleted: false,
            },
          };
        },
      },
    },
  },
  ...(cookieDomain
    ? {
        advanced: {
          crossSubDomainCookies: {
            enabled: true,
            domain: cookieDomain,
          },
        },
      }
    : {}),
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;
export type AuthUser = AuthSession["user"] & {
  userType: UserType;
  role: UserRole;
  onboardingCompleted: boolean;
};
