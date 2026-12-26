import { config } from '~/inseam.config';
import { hasHiddenData, imageType } from '~/model/image-check';

/**
 * Makes 2 smaller copies of a photo in the browser. Drawing it again leaves
 * the camera and location data behind.
 */
export async function preparePhoto(file: File): Promise<{ large: Blob; small: Blob; w: number; h: number }> {
  if (file.size > config.limits.photoMb * 1024 * 1024) throw new Error(`Use a photo under ${config.limits.photoMb} MB. This one is ${(file.size / 1048576).toFixed(1)} MB.`);
  if (!imageType(new Uint8Array(await file.slice(0, 16).arrayBuffer()))) throw new Error('Use a JPEG, PNG, or WebP photo.');
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new Error('This photo is damaged and can’t be read.'); }
  const large = await shrink(bitmap, 1600);
  const small = await shrink(bitmap, 800);
  bitmap.close();
  return { large: large.blob, small: small.blob, w: large.w, h: large.h };
}

async function shrink(bitmap: ImageBitmap, side: number) {
  const k = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * k));
  canvas.height = Math.max(1, Math.round(bitmap.height * k));
  const c = canvas.getContext('2d')!;
  c.imageSmoothingQuality = 'high';
  c.fillStyle = '#fff';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return { blob: await encode(canvas), w: canvas.width, h: canvas.height };
}

export async function encode(canvas: HTMLCanvasElement, type = 'image/webp'): Promise<Blob> {
  const make = (t: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, t, 0.84));
  // Some browsers can't write WebP and quietly return PNG.
  let blob = await make(type);
  if (blob?.type !== type) blob = await make('image/jpeg');
  if (!blob) throw new Error('This browser couldn’t resize the photo.');
  if (hasHiddenData(new Uint8Array(await blob.arrayBuffer()))) throw new Error('This browser left hidden data in the photo, so it wasn’t kept.');
  return blob;
}

/** The picture that shows when somebody shares the page: name, work, and portrait. */
export async function drawCard(o: { name: string; headline: string; nameFont: string; textFont: string; caps: boolean; portrait?: string }): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fff';
  c.fillRect(0, 0, 1200, 630);
  let width = 1040;
  if (o.portrait) {
    const img = new Image();
    img.src = o.portrait;
    try {
      await img.decode();
      const k = Math.max(480 / img.naturalWidth, 630 / img.naturalHeight);
      c.save();
      c.beginPath(); c.rect(720, 0, 480, 630); c.clip();
      c.drawImage(img, 720 + (480 - img.naturalWidth * k) / 2, (630 - img.naturalHeight * k) * 0.3, img.naturalWidth * k, img.naturalHeight * k);
      c.restore();
      width = 580;
    } catch { /* a card without a portrait is still a good card */ }
  }
  c.fillStyle = config.colors.thread;
  c.textBaseline = 'alphabetic';
  const fit = (text: string, font: string, size: number, most: number, maxLines: number) => {
    for (let s = size; ; s -= 4) {
      c.font = font.replace('$', String(s));
      const lines: string[] = [];
      for (const w of text.split(/\s+/)) { const next = lines.length ? `${lines.at(-1)} ${w}` : w; if (lines.length && c.measureText(next).width <= most) lines[lines.length - 1] = next; else lines.push(w); }
      if ((lines.length <= maxLines && lines.every((l) => c.measureText(l).width <= most)) || s <= 28) return { size: s, lines: lines.slice(0, maxLines) };
    }
  };
  await Promise.all([document.fonts.load(o.nameFont.replace('$', '80')), document.fonts.load(o.textFont.replace('$', '30'))]).catch(() => {});
  const name = fit(o.caps ? o.name.toUpperCase() : o.name, o.nameFont, 104, width, 3);
  const under = o.headline ? fit(o.headline, o.textFont, 34, width, 3) : null;
  let y = 90 + name.size * 0.72;
  c.font = o.nameFont.replace('$', String(name.size));
  for (const l of name.lines) { c.fillText(l, 80, y); y += name.size * 1.02; }
  if (under) {
    c.font = o.textFont.replace('$', String(under.size));
    y += under.size * 0.4;
    for (const l of under.lines) { c.fillText(l, 80, y); y += under.size * 1.35; }
  }
  return encode(canvas, 'image/jpeg');
}
