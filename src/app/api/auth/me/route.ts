import { NextResponse } from "next/server";
import { configGuard } from "@/lib/spl/guards";
import { getActiveSession } from "@/lib/auth";
import { jsonError } from "@/lib/api-response";

export async function GET() {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const user = await getActiveSession();
  if (!user) {
    return jsonError("UNAUTHORIZED", "Belum login.", 401);
  }

  return NextResponse.json({ user });
}
