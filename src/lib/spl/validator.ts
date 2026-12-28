// FR-CFG-01 & NFR-07 — pemuat dan validator konfigurasi produk SPL (grup OR/XOR dan batasan C1–C4).
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { ProductConfig } from "./types";

const ProductConfigSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  tagline: z.string().min(1),
  features: z.object({
    cashDonation: z.boolean(),
    contactPerson: z.boolean(),
    needsAssessment: z.boolean(),
    procurement: z.boolean(),
    expiryTracking: z.boolean(),
    digitalSignature: z.boolean(),
    recordRecipient: z.boolean(),
    vulnerablePriority: z.boolean(),
    csvExport: z.boolean(),
    publicPortal: z.boolean(),
    shelterScale: z.enum(["SINGLE", "MULTI"]),
    language: z.enum(["id", "en"]),
  }),
});

export class ProductConfigError extends Error {
  violations: string[];

  constructor(message: string, violations: string[] = []) {
    super(message);
    this.name = "ProductConfigError";
    this.violations = violations;
  }
}

/**
 * Memvalidasi konfigurasi produk SPL terhadap aturan grup OR/XOR dan 4 batasan lintas-pohon (C1-C4).
 */
export function validateProductConfig(raw: unknown): ProductConfig {
  const parsed = ProductConfigSchema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
    throw new ProductConfigError("Struktur konfigurasi produk tidak valid.", details);
  }

  const config = parsed.data;
  const f = config.features;
  const violations: string[] = [];

  // Grup OR: Mode Verifikasi Distribusi (minimal 1 aktif)
  if (!f.recordRecipient && !f.digitalSignature) {
    violations.push(
      "OR: Mode Verifikasi Distribusi wajib memilih minimal satu antara recordRecipient atau digitalSignature"
    );
  }

  // C1: Pengadaan ke Pemasok membutuhkan Donasi Uang
  if (f.procurement && !f.cashDonation) {
    violations.push("C1: Pengadaan membutuhkan Donasi Uang (cashDonation)");
  }

  // C2: Pengadaan ke Pemasok membutuhkan Identifikasi Kebutuhan Bantuan
  if (f.procurement && !f.needsAssessment) {
    violations.push("C2: Pengadaan membutuhkan Identifikasi Kebutuhan Bantuan (needsAssessment)");
  }

  // C3: Prioritas Kelompok Rentan membutuhkan Identifikasi Kebutuhan Bantuan
  if (f.vulnerablePriority && !f.needsAssessment) {
    violations.push(
      "C3: Prioritas Kelompok Rentan membutuhkan Identifikasi Kebutuhan Bantuan (needsAssessment)"
    );
  }

  // C4: Posko Tunggal tidak boleh bersama Narahubung (ContactPerson)
  if (f.shelterScale === "SINGLE" && f.contactPerson) {
    violations.push("C4: Posko Tunggal tidak boleh mengaktifkan Narahubung (contactPerson)");
  }

  if (violations.length > 0) {
    throw new ProductConfigError(
      `Konfigurasi produk "${config.id}" melanggar aturan model fitur: ${violations.join("; ")}`,
      violations
    );
  }

  return config;
}

export function getActiveConfigName(): string {
  return process.env.PRODUCT_CONFIG?.trim() || "posko-terpadu";
}

export function loadProductConfig(configName = getActiveConfigName()): ProductConfig {
  const filePath = path.join(process.cwd(), "config", "products", `${configName}.json`);
  if (!fs.existsSync(filePath)) {
    throw new ProductConfigError(
      `File konfigurasi produk tidak ditemukan: config/products/${configName}.json`
    );
  }

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(fs.readFileSync(filePath, "utf-8"));
  } catch (err) {
    throw new ProductConfigError(
      `Gagal membaca JSON konfigurasi produk "${configName}": ${(err as Error).message}`
    );
  }

  return validateProductConfig(rawJson);
}

let cachedConfigName: string | null = null;
let cachedConfig: ProductConfig | null = null;

export function getProductConfig(): ProductConfig {
  const currentName = getActiveConfigName();
  if (cachedConfig && cachedConfigName === currentName) {
    return cachedConfig;
  }
  const validated = loadProductConfig(currentName);
  cachedConfig = validated;
  cachedConfigName = currentName;
  return validated;
}

export function resetProductConfigCache(): void {
  cachedConfig = null;
  cachedConfigName = null;
}
