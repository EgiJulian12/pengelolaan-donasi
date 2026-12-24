import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { configGuard } from "@/lib/spl/guards";
import {
  filterEffectiveRoles,
  SESSION_COOKIE_NAME,
  signSession,
  verifyPassword,
} from "@/lib/auth";
import { handleZodError, jsonError } from "@/lib/api-response";

const LoginSchema = z.object({
  email: z.string().email("Format email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export async function POST(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const { email, password } = parsed.data;
    const petugas = await prisma.petugas.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!petugas || !(await verifyPassword(password, petugas.passwordHash))) {
      return jsonError("UNAUTHORIZED", "Email atau kata sandi salah.", 401);
    }

    if (!petugas.aktif) {
      return jsonError("FORBIDDEN", "Akun petugas sedang dinonaktifkan.", 403);
    }

    const effectiveRoles = filterEffectiveRoles(petugas.roles);
    if (effectiveRoles.length === 0) {
      return jsonError(
        "FORBIDDEN",
        "Peran akun ini tidak aktif pada konfigurasi produk saat ini.",
        403
      );
    }

    const sessionPayload = {
      userId: petugas.id,
      email: petugas.email,
      namaLengkap: petugas.namaLengkap,
      roles: effectiveRoles,
      poskoId: petugas.poskoId,
    };

    const token = await signSession(sessionPayload);
    const response = NextResponse.json({ user: sessionPayload });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (err) {
    console.error("[POST /api/auth/login]", err);
    return jsonError("INTERNAL_ERROR", "Terjadi kesalahan saat memproses login.", 500);
  }
}
