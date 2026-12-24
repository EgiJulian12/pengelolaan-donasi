import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function jsonError(error: string, message: string, status: number) {
  return NextResponse.json({ error, message }, { status });
}

export function handleZodError(err: ZodError) {
  const details = err.issues.map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; ");
  return jsonError("VALIDATION_ERROR", details || "Input tidak valid.", 400);
}
