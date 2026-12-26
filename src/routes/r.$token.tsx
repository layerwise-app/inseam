import { useEffect, useMemo, useState } from 'react';
import { createFileRoute, notFound } from '@tanstack/react-router';
import { fileName, resumePdf } from '~/client/export';
import { download } from '~/components/kit';
import { PoweredBy } from '~/components/Shell';
import { Sheet } from '~/components/maker/Sheet';
import { layoutLetter, layoutResume } from '~/engine/layout';
import { getSharedResume, noteOpen } from '~/lib/inseam.functions';
import { getStyle } from '~/resume-styles';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/r/$token')({
  loader: async ({ params }) => {
    const shared = await getSharedResume({ data: { token: params.token } });
    if (!shared) throw notFound();
    return shared;
  },
  notFoundComponent: LinkOff,
  head: ({ loaderData }) => {
    const base = seo({ title: loaderData ? `${loaderData.doc.name}, resume` : 'This link is off', noindex: true });
    return { ...base, meta: [...base.meta, { name: 'referrer', content: 'no-referrer' }] };
  },
  component: Shared
});

let counted = '';
function Shared() {
  const shared = Route.useLoaderData();
  const { token } = Route.useParams();
  const [problem, setProblem] = useState('');
  useEffect(() => {
    if (counted === token) return;
    counted = token;
    void noteOpen({ data: { token } }).catch(() => {});
  }, [token]);
  const style = getStyle(shared.style);
  const layout = useMemo(() => layoutResume(shared.doc, style, shared.paper), [shared]);
  const letter = useMemo(() => (shared.letter ? layoutLetter(shared.letter, style, shared.paper) : null), [shared]);
  return (
    <div className="mat on-mat flex min-h-dvh flex-col">
      <main className="mx-auto w-full max-w-[860px] flex-1 px-3 pb-12 pt-5 sm:px-6">
        <div className="mb-4 flex items-center justify-between gap-4"><h1 className="text-[17px] font-semibold">{shared.doc.name}, resume</h1>
          <button type="button" className="btn btn-mat" onClick={() => void resumePdf(shared.doc, style, shared.paper).then((b) => download(`${fileName(shared.doc.name, 'Resume')}.pdf`, b as BlobPart, 'application/pdf')).catch((e: Error) => setProblem(e.message))}>Download PDF</button></div>
        {problem ? <p role="alert" className="mb-3">{problem}</p> : null}
        {layout.pages.map((_, i) => <div key={i} className={i ? 'page-seam' : ''}><Sheet layout={layout} index={i} label={`Resume, page ${i + 1}`} /></div>)}
        {letter ? <><h2 className="mb-3 mt-8 text-[17px] font-semibold">Cover letter</h2>{letter.pages.map((_, i) => <Sheet key={i} layout={letter} index={i} label={`Cover letter, page ${i + 1}`} />)}</> : null}
      </main>
      <footer className="border-t border-mat-line bg-mat-deep px-4 py-4"><div className="mx-auto max-w-[812px]"><PoweredBy dark /></div></footer>
    </div>
  );
}

function LinkOff() {
  return (
    <div className="mat on-mat grid min-h-dvh place-items-center px-4"><main className="slip on-paper max-w-md p-8"><h1 className="text-[24px] font-semibold leading-tight">This link doesn’t open anything</h1><p className="mt-3 text-[16px] leading-[1.5]">It may have been turned off, or a letter may be missing from the address. Ask the person who sent it for a new link.</p></main></div>
  );
}
