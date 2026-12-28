// FR-USR-01, FR-USR-02, FR-DON-03 & NFR-04 — autentikasi sesi JWT, RBAC, hash kata sandi, dan penyaringan peran.
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import type { RolePetugas } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getProductConfig } from "@/lib/spl/validator";
import { jsonError } from "./api-response";

export const SESSION_COOKIE_NAME = "poskolog_session";

export interface SessionPayload {
  userId: string;
  email: string;
  namaLengkap: string;
  roles: RolePetugas[];
  poskoId?: string | null;
}

function getSecretKey() {
  const secret = process.env.AUTH_SECRET || "poskolog-super-secret-key-2026-change-me";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.namaLengkap !== "string" ||
      !Array.isArray(payload.roles)
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      email: payload.email,
      namaLengkap: payload.namaLengkap,
      roles: payload.roles as RolePetugas[],
      poskoId: typeof payload.poskoId === "string" ? payload.poskoId : null,
    };
  } catch {
    return null;
  }
}

export function filterEffectiveRoles(roles: RolePetugas[]): RolePetugas[] {
  try {
    const config = getProductConfig();
    if (!config.features.contactPerson) {
      return roles.filter((r) => r !== "CONTACT_PERSON");
    }
  } catch {
    // Biarkan configGuard menangani konfigurasi tidak valid
  }
  return roles;
}

export async function getActiveSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const decoded = await verifySessionToken(token);
  if (!decoded) return null;

  const petugas = await prisma.petugas.findUnique({
    where: { id: decoded.userId },
    select: {
      id: true,
      email: true,
      namaLengkap: true,
      roles: true,
      aktif: true,
      poskoId: true,
    },
  });

  if (!petugas || !petugas.aktif) return null;

  const effectiveRoles = filterEffectiveRoles(petugas.roles);
  if (effectiveRoles.length === 0) return null;

  return {
    userId: petugas.id,
    email: petugas.email,
    namaLengkap: petugas.namaLengkap,
    roles: effectiveRoles,
    poskoId: petugas.poskoId,
  };
}

type AuthResult =
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse };

export async function requireAuth(allowedRoles?: RolePetugas[]): Promise<AuthResult> {
  const session = await getActiveSession();
  if (!session) {
    return {
      ok: false,
      response: jsonError("UNAUTHORIZED", "Sesi tidak valid atau belum login.", 401),
    };
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const hasRole = session.roles.some((r) => allowedRoles.includes(r));
    if (!hasRole) {
      return {
        ok: false,
        response: jsonError(
          "FORBIDDEN",
          "Peran akun Anda tidak memiliki izin untuk aksi ini.",
          403
        ),
      };
    }
  }

  return { ok: true, session };
}
