import { FishIdError } from './types';

export type ImagePayload = {
  base64: string;
  mimeType: string;
  dataUrl: string;
};

function parseDataUrl(uri: string): ImagePayload | null {
  const match = /^data:([^;]+);base64,(.+)$/s.exec(uri);
  if (!match) return null;
  return {
    mimeType: match[1],
    base64: match[2],
    dataUrl: uri,
  };
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Could not read image as data URL'));
        return;
      }
      const payload = parseDataUrl(result);
      if (!payload) {
        reject(new Error('Unexpected FileReader result'));
        return;
      }
      resolve(payload.base64);
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader failed'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Convert a photo URI (data URL, blob URL, or http) into base64 + mime for APIs.
 */
export async function uriToImagePayload(uri: string): Promise<ImagePayload> {
  const fromData = parseDataUrl(uri);
  if (fromData) return fromData;

  try {
    const response = await fetch(uri);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const blob = await response.blob();
    const mimeType = blob.type || 'image/jpeg';
    const base64 = await blobToBase64(blob);
    return {
      base64,
      mimeType,
      dataUrl: `data:${mimeType};base64,${base64}`,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new FishIdError(
      'image_read_failed',
      'Could not read the photo for AI identification.',
      message
    );
  }
}
