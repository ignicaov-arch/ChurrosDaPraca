import {
  buildUploadMediaKey,
  detectImageMimeFromMagicBytes,
  validateMediaKey
} from '../domain/media.rules';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export async function uploadValidatedImageToR2(
  bucket: R2Bucket,
  rawBytes: ArrayBuffer
): Promise<{ key: string; mime: string } | { error: string; status: 400 | 415 }> {
  if (rawBytes.byteLength === 0 || rawBytes.byteLength > MAX_UPLOAD_BYTES) {
    return { error: 'Arquivo deve ter entre 1 byte e 5 MB.', status: 400 };
  }

  const uint8 = new Uint8Array(rawBytes);
  const detectedMime = detectImageMimeFromMagicBytes(uint8);
  if (!detectedMime) {
    return {
      error: 'Formato não permitido. Envie apenas JPG, PNG ou WebP válidos.',
      status: 415
    };
  }

  const key = buildUploadMediaKey(detectedMime);
  await bucket.put(key, rawBytes, {
    httpMetadata: {
      contentType: detectedMime,
      cacheControl: 'public, max-age=31536000, immutable'
    }
  });

  return { key, mime: detectedMime };
}

export async function getMediaFromR2(
  bucket: R2Bucket,
  rawKey: string
): Promise<{ body: ReadableStream | ArrayBuffer; contentType: string } | null> {
  const safeKey = validateMediaKey(rawKey);
  if (!safeKey) return null;

  const obj = await bucket.get(safeKey);
  if (!obj) return null;

  return {
    body: obj.body,
    contentType: obj.httpMetadata?.contentType || 'image/webp'
  };
}
