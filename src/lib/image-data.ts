// Validasi bersama untuk foto bukti transfer (data URL base64).
export const MAX_BUKTI_LENGTH = 4_500_000; // ± 3,3 MB biner

const IMAGE_DATA_URL_RE = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=\s]+$/;

export function isValidImageDataUrl(value: string): boolean {
  return value.length <= MAX_BUKTI_LENGTH && IMAGE_DATA_URL_RE.test(value);
}
