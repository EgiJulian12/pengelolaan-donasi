import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { configGuard } from "@/lib/spl/guards";
import { hashPassword, requireAuth } from "@/lib/auth";
import { handleZodError, jsonError } from "@/lib/api-response";
import { validatePoskoScope } from "@/lib/spl/scope";

const RoleEnum = z.enum(["PANITIA", "CONTACT_PERSON", "RELAWAN"]);

const CreateUserSchema = z.object({
  namaLengkap: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  nomorTelepon: z.string().min(5),
  asalKomunitasAtauInstansi: z.string().min(2),
  jadwalShift: z.string().min(2),
  roles: z.array(RoleEnum).min(1),
  poskoId: z.string().optional(),
  jabatanKepanitiaan: z.string().optional(),
  wewenangPengadaan: z.string().optional(),
  saluranKomunikasi: z.string().optional(),
  jamSiaga: z.string().optional(),
  areaLayananDonatur: z.string().optional(),
  areaTugasLapangan: z.string().optional(),
  keahlianKhusus: z.string().optional(),
});

const PatchUserSchema = z.object({
  id: z.string().min(1),
  aktif: z.boolean().optional(),
  roles: z.array(RoleEnum).min(1).optional(),
  jadwalShift: z.string().min(2).optional(),
  poskoId: z.string().nullable().optional(),
  jabatanKepanitiaan: z.string().optional(),
  wewenangPengadaan: z.string().optional(),
  saluranKomunikasi: z.string().optional(),
  jamSiaga: z.string().optional(),
  areaLayananDonatur: z.string().optional(),
  areaTugasLapangan: z.string().optional(),
  keahlianKhusus: z.string().optional(),
});

export async function GET() {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA"]);
  if (!auth.ok) return auth.response;

  const rows = await prisma.petugas.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      posko: { select: { id: true, namaPosko: true } },
      panitia: true,
      contactPerson: true,
      relawan: true,
    },
  });

  // FR-DON-03: peran CONTACT_PERSON hanya ditampilkan bila fitur Narahubung aktif.
  // Akun yang hanya memegang peran tersebut tidak ikut ditampilkan pada varian non-CP.
  const contactPersonEnabled = guard.config.features.contactPerson;

  const users = rows
    .map((u) => ({
      id: u.id,
      namaLengkap: u.namaLengkap,
      email: u.email,
      nomorTelepon: u.nomorTelepon,
      asalKomunitasAtauInstansi: u.asalKomunitasAtauInstansi,
      jadwalShift: u.jadwalShift,
      roles: contactPersonEnabled
        ? u.roles
        : u.roles.filter((r) => r !== "CONTACT_PERSON"),
      aktif: u.aktif,
      posko: u.posko,
      jabatanKepanitiaan: u.panitia?.jabatanKepanitiaan ?? null,
      wewenangPengadaan: u.panitia?.wewenangPengadaan ?? null,
      saluranKomunikasi: contactPersonEnabled ? (u.contactPerson?.saluranKomunikasi ?? null) : null,
      jamSiaga: contactPersonEnabled ? (u.contactPerson?.jamSiaga ?? null) : null,
      areaLayananDonatur: contactPersonEnabled
        ? (u.contactPerson?.areaLayananDonatur ?? null)
        : null,
      areaTugasLapangan: u.relawan?.areaTugasLapangan ?? null,
      keahlianKhusus: u.relawan?.keahlianKhusus ?? null,
    }))
    .filter((u) => u.roles.length > 0);

  return NextResponse.json({ users });
}

export async function POST(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = CreateUserSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const data = parsed.data;
    if (!guard.config.features.contactPerson && data.roles.includes("CONTACT_PERSON")) {
      return jsonError(
        "FEATURE_DISABLED",
        "Peran CONTACT_PERSON tidak tersedia karena fitur Narahubung tidak aktif.",
        400
      );
    }

    if (data.poskoId) {
      const scope = await validatePoskoScope(data.poskoId);
      if (!scope.ok) return scope.response;
    }

    const exists = await prisma.petugas.findUnique({
      where: { email: data.email.toLowerCase().trim() },
    });
    if (exists) {
      return jsonError("CONFLICT", "Email petugas sudah terdaftar.", 409);
    }

    const passwordHash = await hashPassword(data.password);
    const created = await prisma.petugas.create({
      data: {
        namaLengkap: data.namaLengkap,
        email: data.email.toLowerCase().trim(),
        passwordHash,
        nomorTelepon: data.nomorTelepon,
        asalKomunitasAtauInstansi: data.asalKomunitasAtauInstansi,
        jadwalShift: data.jadwalShift,
        roles: data.roles,
        poskoId: data.poskoId || null,
        ...(data.roles.includes("PANITIA")
          ? {
              panitia: {
                create: {
                  jabatanKepanitiaan: data.jabatanKepanitiaan ?? null,
                  wewenangPengadaan: data.wewenangPengadaan ?? null,
                },
              },
            }
          : {}),
        ...(data.roles.includes("CONTACT_PERSON")
          ? {
              contactPerson: {
                create: {
                  saluranKomunikasi: data.saluranKomunikasi ?? null,
                  jamSiaga: data.jamSiaga ?? null,
                  areaLayananDonatur: data.areaLayananDonatur ?? null,
                },
              },
            }
          : {}),
        ...(data.roles.includes("RELAWAN")
          ? {
              relawan: {
                create: {
                  areaTugasLapangan: data.areaTugasLapangan ?? null,
                  keahlianKhusus: data.keahlianKhusus ?? null,
                },
              },
            }
          : {}),
      },
      select: { id: true, namaLengkap: true, email: true, roles: true, aktif: true },
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/users]", err);
    return jsonError("INTERNAL_ERROR", "Gagal menambahkan petugas.", 500);
  }
}

export async function PATCH(request: NextRequest) {
  const guard = configGuard();
  if (!guard.ok) return guard.response;

  const auth = await requireAuth(["PANITIA"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = PatchUserSchema.safeParse(body);
    if (!parsed.success) return handleZodError(parsed.error);

    const data = parsed.data;
    if (data.roles && !guard.config.features.contactPerson && data.roles.includes("CONTACT_PERSON")) {
      return jsonError(
        "FEATURE_DISABLED",
        "Peran CONTACT_PERSON tidak tersedia karena fitur Narahubung tidak aktif.",
        400
      );
    }

    const existing = await prisma.petugas.findUnique({ where: { id: data.id } });
    if (!existing) {
      return jsonError("NOT_FOUND", "Petugas tidak ditemukan.", 404);
    }

    const updated = await prisma.petugas.update({
      where: { id: data.id },
      data: {
        ...(data.aktif !== undefined ? { aktif: data.aktif } : {}),
        ...(data.roles !== undefined ? { roles: data.roles } : {}),
        ...(data.jadwalShift !== undefined ? { jadwalShift: data.jadwalShift } : {}),
        ...(data.poskoId !== undefined ? { poskoId: data.poskoId } : {}),
      },
      select: { id: true, namaLengkap: true, email: true, roles: true, aktif: true },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("[PATCH /api/users]", err);
    return jsonError("INTERNAL_ERROR", "Gagal memperbarui data petugas.", 500);
  }
}
