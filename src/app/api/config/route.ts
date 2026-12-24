import { NextResponse } from "next/server";
import { configGuard } from "@/lib/spl/guards";

export async function GET() {
  const guard = configGuard();
  if (!guard.ok) return guard.response;
  return NextResponse.json(guard.config);
}
