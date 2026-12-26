import { createFileRoute, Link } from '@tanstack/react-router';
import { useStore } from '~/client/store';
import { LetterEditor } from '~/components/LetterEditor';
import { ExportMenu } from '~/components/maker/ExportMenu';
import { Frame } from '~/components/maker/Maker';
import { useCutting, useVersion } from '~/components/maker/use-maker';
import { Footer, Header } from '~/components/Shell';
import { config } from '~/inseam.config';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/letter')({
  head: () => seo({ title: `Cover letter, ${config.name}`, noindex: true }),
  component: LetterPage
});

function LetterPage() {
  const v = useVersion();
  const { ready } = useStore();
  const cutting = useCutting(v.version, null);
  return (
    <Frame>
      <Header actions={v.version ? <ExportMenu version={v.version} cutting={cutting} what="letter" /> : null} />
      <main className="on-mat mat flex-1">
        {v.version ? <LetterEditor v={v} cutting={cutting} /> : (
          <div className="grid min-h-[60vh] place-items-center px-4"><div className="slip on-paper max-w-md p-7"><h1 className="text-[22px] font-semibold">{ready ? 'A letter needs a resume first' : 'Laying out the table…'}</h1><p className="mt-2 text-[16px] leading-[1.5]">A letter takes its name, type, and paper from a resume. Start on the <Link to="/" className="link">Resume</Link> tab.</p></div></div>
        )}
      </main>
      <Footer />
    </Frame>
  );
}
