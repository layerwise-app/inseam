import { config } from '~/inseam.config';

const at = (b: Uint8Array, i: number, s: string) => [...s].every((c, j) => b[i + j] === c.charCodeAt(0));

/** Reads the real type from the file's first bytes, not from its name. */
export function imageType(b: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && at(b, 1, 'PNG')) return 'image/png';
  if (at(b, 0, 'RIFF') && at(b, 8, 'WEBP')) return 'image/webp';
  return null;
}

/** True when a file still carries camera or location data. */
export function hasHiddenData(b: Uint8Array): boolean {
  const type = imageType(b);
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (type === 'image/jpeg') {
    let i = 2;
    while (i + 4 < b.length && b[i] === 0xff) {
      const marker = b[i + 1]!;
      if (marker === 0xda) return false;
      if (marker === 0xe1 || marker === 0xed) return true;
      i += 2 + view.getUint16(i + 2);
    }
    return false;
  }
  if (type === 'image/webp') {
    for (let i = 12; i + 8 <= b.length; ) {
      if (at(b, i, 'EXIF') || at(b, i, 'XMP ')) return true;
      const size = view.getUint32(i + 4, true);
      i += 8 + size + (size % 2);
    }
    return false;
  }
  if (type === 'image/png') {
    for (let i = 8; i + 8 <= b.length; ) {
      if (at(b, i + 4, 'eXIf') || at(b, i + 4, 'iTXt') || at(b, i + 4, 'tEXt') || at(b, i + 4, 'zTXt')) return true;
      i += 12 + view.getUint32(i);
    }
  }
  return false;
}

export function imageProblem(b: Uint8Array): string | null {
  if (!b.length) return 'This photo is empty.';
  if (b.length > config.limits.photoMb * 1024 * 1024) return `Use a photo under ${config.limits.photoMb} MB.`;
  if (!imageType(b)) return 'Use a JPEG, PNG, or WebP photo.';
  if (hasHiddenData(b)) return 'This photo still has camera or location data in it. Choose it again.';
  return null;
}
