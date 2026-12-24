import type { Prisma } from "@prisma/client";
import { getProductConfig } from "@/lib/spl/validator";

/**
 * Menaikkan statusPemenuhan KebutuhanBantuan secara otomatis (satu arah)
 * ketika stok di posko bertambah (SRS §3.3 #5).
 */
export async function syncNeedStatusForStock(
  tx: Prisma.TransactionClient,
  poskoId: string,
  barangLogistikId: string
): Promise<void> {
  const config = getProductConfig();
  if (!config.features.needsAssessment) return;

  const stok = await tx.stok.findUnique({
    where: { poskoId_barangLogistikId: { poskoId, barangLogistikId } },
    select: { jumlahTersedia: true },
  });

  const available = stok?.jumlahTersedia ?? 0;
  if (available <= 0) return;

  const needs = await tx.kebutuhanBantuan.findMany({
    where: {
      poskoId,
      barangLogistikId,
      statusPemenuhan: { not: "TERPENUHI" },
    },
  });

  for (const need of needs) {
    if (available >= need.jumlahDibutuhkan) {
      await tx.kebutuhanBantuan.update({
        where: { id: need.id },
        data: { statusPemenuhan: "TERPENUHI" },
      });
    } else if (need.statusPemenuhan === "BELUM_TERPENUHI") {
      await tx.kebutuhanBantuan.update({
        where: { id: need.id },
        data: { statusPemenuhan: "TERPENUHI_SEBAGIAN" },
      });
    }
  }
}
