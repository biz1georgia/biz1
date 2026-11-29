import { connection } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/modules/auth/auth";

async function handle(request: Request): Promise<Response> {
  await connection();
  return toNextJsHandler(getAuth()).GET(request);
}

export const GET = handle;
export const POST = handle;
