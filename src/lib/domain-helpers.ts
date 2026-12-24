import { prisma } from "@/lib/prisma";

export function computeExpiryStatus(
  expiryDate: Date | null,
  expiryEnabled: boolean
): "AMAN" | "MENDEKATI" | "KEDALUWARSA" | null {
  if (!expiryEnabled || !expiryDate) return null;
  const now = new Date();
  if (expiryDate.getTime() < now.getTime()) return "KEDALUWARSA";
  const in14Days = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  if (expiryDate.getTime() <= in14Days.getTime()) return "MENDEKATI";
  return "AMAN";
}

export async function getAvailableCashBalance(poskoId?: string): Promise<number> {
  const [cashAgg, procAgg] = await Promise.all([
    prisma.donasiUang.aggregate({
      where: poskoId ? { donasi: { poskoId } } : undefined,
      _sum: { nominalUang: true },
    }),
    prisma.pengadaan.aggregate({
      where: poskoId ? { poskoId } : undefined,
      _sum: { totalBiaya: true },
    }),
  ]);
  return (cashAgg._sum.nominalUang ?? 0) - (procAgg._sum.totalBiaya ?? 0);
}
