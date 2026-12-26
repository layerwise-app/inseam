import { useState } from 'react';
import { fileName, letterPdf, resumePdf } from '~/client/export';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '~/components/ui/dialog';
import { download, Note } from '~/components/kit';
import { undrawable } from '~/engine/measure';
import { papers } from '~/engine/types';
import { config } from '~/inseam.config';
import { letterText, toBackup, toDocx, toPlainText } from '~/io/export';
import type { Version } from '~/model/records';
import { buildLetter } from '~/model/workspace';
import type { Cutting } from './use-maker';

export function ExportMenu({ version, cutting, what }: { version: Version; cutting: Cutting; what: 'resume' | 'letter' }) {
  const { cut, ws, style, paper } = cutting;
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  if (!cut) return null;
  const letter = what === 'letter' ? buildLetter(ws, version) : null;
  const base = fileName(cut.doc.name, letter ? 'Cover letter' : version.name);
  const missing = undrawable(letter ? letter.body : toPlainText(cut.doc));
  const save = async (make: () => Promise<Uint8Array> | Uint8Array | string, ext: string, type: string, name = base) => {
    setBusy(true); setProblem('');
    try { download(`${name}.${ext}`, (await make()) as BlobPart, type); } catch (e) { setProblem((e as Error).message || 'The file wasn’t made. Try again.'); }
    setBusy(false);
  };
  const row = 'flex w-full items-baseline justify-between gap-4 border-t border-rule py-3 text-left hover:bg-paper-soft disabled:text-thread-soft';
  return (
    <Dialog>
      <DialogTrigger asChild><button type="button" className="btn btn-mat">Export</button></DialogTrigger>
      <DialogContent className="gap-0 sm:max-w-md">
        <DialogTitle className="text-[19px]">Export {letter ? 'the letter' : `“${version.name}”`}</DialogTitle>
        <DialogDescription className="mb-3 mt-1 text-[14px]">Made in this browser. Nothing is uploaded.</DialogDescription>
        <button type="button" className={row} disabled={busy} onClick={() => void save(() => (letter ? letterPdf(letter, style, paper) : resumePdf(cut.doc, style, paper)), 'pdf', 'application/pdf')}>
          <span className="font-semibold">PDF</span><span className="text-[13px] text-thread-soft">{busy ? 'Making the file…' : `${papers[paper].label}, ${style.name}. For applying and printing.`}</span></button>
        {config.parts.wordExport ? <button type="button" className={row} disabled={busy} onClick={() => void save(() => toDocx(letter ?? cut.doc, style, paper), 'docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')}>
          <span className="font-semibold">Word</span><span className="text-[13px] text-thread-soft">For employers who ask for .docx.</span></button> : null}
        <button type="button" className={row} disabled={busy} onClick={() => void save(() => (letter ? letterText(letter) : toPlainText(cut.doc)), 'txt', 'text/plain;charset=utf-8')}>
          <span className="font-semibold">Plain text</span><span className="text-[13px] text-thread-soft">For pasting into forms.</span></button>
        <button type="button" className={row} disabled={busy} onClick={() => void save(() => toBackup(ws), 'inseam.json', 'application/json', fileName(cut.doc.name, 'everything'))}>
          <span className="font-semibold">Everything</span><span className="text-[13px] text-thread-soft">All lines and versions, to import again.</span></button>
        {missing.length ? <Note className="border-t border-rule pt-3">These fonts can’t draw {missing.slice(0, 6).join(' ')}. The PDF shows an empty box for them, and copying the text still works.</Note> : null}
        {problem ? <Note tone="warn" className="pt-2">{problem}</Note> : null}
      </DialogContent>
    </Dialog>
  );
}
