export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getProductConfig } = await import("@/lib/spl/validator");
    const config = getProductConfig();
    console.info(
      `[SPL] Konfigurasi produk aktif tervalidasi: ${config.id} (${config.features.shelterScale}, lang=${config.features.language})`
    );
  }
}
