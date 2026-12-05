import "server-only";

import { headers } from "next/headers";
import { connection } from "next/server";
import { getAuth, type AuthSession } from "@/modules/auth/auth";
import {
  resolveRequestContext,
  type RequestContext,
} from "@/modules/auth/request-context";

export type HostSession = {
  session: AuthSession["session"];
  user: AuthSession["user"];
  context: RequestContext;
};

export async function getHostSession(): Promise<HostSession | null> {
  await connection();
  const requestHeaders = await headers();
  const data = await getAuth().api.getSession({ headers: requestHeaders });
  if (!data) return null;

  const context = await resolveRequestContext(requestHeaders);
  if (!context) return null;

  if (context.type === "platform") {
    if (data.session.businessId !== null) return null;
  } else if (data.session.businessId !== context.businessId) {
    return null;
  }

  return {
    session: data.session,
    user: data.user,
    context,
  };
}
