export type AllowedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

const MEDIA_KEY_REGEX = /^(?:defaults|backgrounds)\/[a-z0-9][a-z0-9-]{2,64}\.(?:webp|png|jpg)$/;

export function detectImageMimeFromMagicBytes(bytes: Uint8Array): AllowedImageMime | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

export function validateMediaKey(key: string): string | null {
  if (!key || key.includes('..') || key.includes('%') || key.includes('\0')) {
    return null;
  }
  return MEDIA_KEY_REGEX.test(key) ? key : null;
}

export function buildUploadMediaKey(mime: AllowedImageMime): string {
  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  return `backgrounds/bg-${crypto.randomUUID().toLowerCase()}.${ext}`;
}
