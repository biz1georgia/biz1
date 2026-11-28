import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { sendPasswordResetEmail } from "./email";
import { getRootHost, resolveRequestContext } from "./request-context";

const rootHost = getRootHost();
if (!rootHost) {
  throw new Error("NEXT_PUBLIC_ROOT_DOMAIN must be configured for authentication.");
}

const protocol = process.env.NODE_ENV === "development" ? "http" : "https";
const rootUrl = `${protocol}://${rootHost}`;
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
  baseURL: {
    allowedHosts: [rootHost, `*.${rootHost}`],
    protocol,
  },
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
            redirectURI: `${rootUrl}/api/auth/callback/google`,
          },
        },
      }
    : {}),
  session: {
    additionalFields: {
      businessId: {
        type: "string",
        required: false,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (newUser) => ({
          data: {
            ...newUser,
            email: newUser.email.trim().toLowerCase(),
          },
        }),
      },
    },
    session: {
      create: {
        before: async (newSession, context) => {
          const headers = context?.request?.headers ?? context?.headers;
          if (!headers) return false;

          const requestContext = await resolveRequestContext(headers);
          if (!requestContext) return false;

          return {
            data: {
              ...newSession,
              businessId:
                requestContext.type === "business"
                  ? requestContext.businessId
                  : null,
            },
          };
        },
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (context) => {
      if (
        !context.path.startsWith("/sign-in/social") &&
        context.path !== "/link-social"
      ) {
        return;
      }

      const requestContext = await resolveRequestContext(
        context.request?.headers ?? context.headers
      );
      if (requestContext?.type !== "platform") {
        throw new APIError("FORBIDDEN", {
          message: "Social sign-in is only available on the platform host.",
        });
      }
    }),
  },
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;
export type AuthUser = AuthSession["user"];
