import { NextResponse } from "next/server";
import { getMyAccessSummary } from "@/modules/access/access";

export async function GET() {
  const summary = await getMyAccessSummary();
  if (!summary) {
    return NextResponse.json({ access: null }, { status: 401 });
  }

  return NextResponse.json({ access: summary });
}
