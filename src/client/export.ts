import { layoutLetter, layoutResume } from '~/engine/layout';
import { writePdf } from '~/engine/pdf';
import type { LetterDoc, Paper, ResumeDoc, ResumeStyle } from '~/engine/types';
import type { FaceId } from '~/inseam.config';

const files = new Map<FaceId, Promise<Uint8Array>>();
const loadFont = (face: FaceId) => {
  let f = files.get(face);
  if (!f) {
    f = fetch(`/fonts/${face}.ttf`).then(async (r) => {
      if (!r.ok) throw new Error('A font didn’t load. Check your connection and try again.');
      return new Uint8Array(await r.arrayBuffer());
    });
    f.catch(() => files.delete(face));
    files.set(face, f);
  }
  return f;
};

export const resumePdf = (doc: ResumeDoc, style: ResumeStyle, paper: Paper) =>
  writePdf({ title: `${doc.name || 'My'} resume`, author: doc.name, layouts: [layoutResume(doc, style, paper)], font: loadFont, created: new Date() });
export const letterPdf = (doc: LetterDoc, style: ResumeStyle, paper: Paper) =>
  writePdf({ title: `${doc.name || 'My'} cover letter`, author: doc.name, layouts: [layoutLetter(doc, style, paper)], font: loadFont, created: new Date() });

export const fileName = (...parts: string[]) =>
  parts.map((p) => p.replace(/’/g, "'").replace(/[^\p{L}\p{N} .,'-]+/gu, ' ').trim()).filter(Boolean).join(' - ').slice(0, 100) || 'Resume';
