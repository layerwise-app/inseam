import { formatRange } from '~/engine/dates';
import type { DocSection } from '~/engine/types';
import { cn } from '~/lib/utils';
import type { PublicPage, PublicPhoto } from '~/server/page-view';
import { getStyle } from '~/resume-styles';
import { cssFace } from './maker/Sheet';

/**
 * A personal page in 1 of 3 layouts. Each resume style names its layout and
 * lends the page its fonts, so a resume and a page look like 1 person's work.
 * Layouts follow the box they are in, so the preview shows the phone view too.
 */
export function PersonalPage({ page, eager = true }: { page: PublicPage; eager?: boolean }) {
  const style = getStyle(page.style);
  const fonts = {
    '--name-font': `${cssFace(style.name_.face).fontFamily}, serif`, '--name-weight': cssFace(style.name_.face).fontWeight,
    '--head-font': `${cssFace(style.heading.face).fontFamily}, serif`, '--head-weight': cssFace(style.heading.face).fontWeight, '--head-style': cssFace(style.heading.face).fontStyle,
    '--text-font': `${cssFace(style.body.face).fontFamily}, serif`, '--strong-weight': cssFace(style.entry.title.face).fontWeight === 400 ? 600 : cssFace(style.entry.title.face).fontWeight
  } as React.CSSProperties;
  const Layout = { broadside: Broadside, column: Column, window: Window }[style.page];
  return <div className={cn('pp on-paper', `pp-${style.page}`, `pp-${style.id}`)} style={fonts}><Layout page={page} caps={!!style.name_.caps} eager={eager} /></div>;
}
type Props = { page: PublicPage; caps: boolean; eager: boolean };

const Pic = ({ photo, sizes, className, eager }: { photo: PublicPhoto; sizes: string; className?: string; eager?: boolean }) => (
  <img src={photo.url || undefined} srcSet={photo.small !== photo.url ? `${photo.small} 800w, ${photo.url} ${photo.w || 1600}w` : undefined} sizes={sizes} alt={photo.alt} width={photo.w || 1600} height={photo.h || 1200} loading={eager ? 'eager' : 'lazy'} className={cn('block h-auto w-full object-cover', className)} />
);
const Figure = ({ photo, sizes, className }: { photo: PublicPhoto; sizes: string; className?: string }) => (
  <figure className={className}><Pic photo={photo} sizes={sizes} />{photo.caption ? <figcaption className="pp-small mt-2">{photo.caption}</figcaption> : null}</figure>
);

function Contact({ page, className }: { page: PublicPage; className?: string }) {
  const items: { text: string; href?: string }[] = [
    ...(page.city ? [{ text: page.city }] : []),
    ...(page.street ? [{ text: page.street }] : []),
    ...(page.phone ? [{ text: page.phone, href: `tel:${page.phone.replace(/[^\d+]/g, '')}` }] : []),
    ...(page.email ? [{ text: page.email, href: `mailto:${page.email}` }] : []),
    ...page.links.map((l) => ({ text: l.label, href: l.url }))
  ];
  if (!items.length) return null;
  return <ul className={cn('flex flex-wrap gap-x-6 gap-y-1', className)}>{items.map((c) => <li key={c.text}>{c.href ? <a href={c.href} className="pp-link" rel="noopener">{c.text}</a> : c.text}</li>)}</ul>;
}

function Sections({ sections, className }: { sections: DocSection[]; className?: string }) {
  return (
    <div className={className}>
      {sections.filter((s) => s.kind !== 'summary').map((s) => (
        <section key={s.kind} className="pp-section">
          <h2 className="pp-heading">{s.label}</h2>
          <div className="pp-entries">
            {s.entries.map((e) => (
              <article key={e.id} className="pp-entry">
                {e.title || e.org ? (
                  <header>
                    <h3 className="pp-title">{e.title || e.org}</h3>
                    <p className="pp-org">{[e.title ? e.org : '', e.place].filter(Boolean).join(', ')}</p>
                    {e.start || e.end ? <p className="pp-date">{formatRange(e.start, e.end, 'long')}</p> : null}
                  </header>
                ) : null}
                {e.lines.length ? <ul className={cn('pp-lines', !(e.title || e.org) && 'pp-bare')}>{e.lines.map((l) => <li key={l.id}>{l.text}</li>)}</ul> : null}
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
const summaryOf = (p: PublicPage) => p.intro || p.sections.find((s) => s.kind === 'summary')?.entries[0]?.lines[0]?.text || '';
const Paragraphs = ({ text, className }: { text: string; className?: string }) => text ? <div className={className}>{text.split(/\n+/).filter(Boolean).map((p, i) => <p key={i} className={i ? 'mt-4' : ''}>{p}</p>)}</div> : null;

/** Selvage and Placket: a title page. The portrait stands beside the words. */
function Broadside({ page, eager }: Props) {
  const [first, ...rest] = page.photos;
  return (
    <main className="mx-auto max-w-[1120px] px-5 pb-20 pt-12 @3xl:px-10 @3xl:pt-20">
      <div className={cn('grid items-end gap-x-14 gap-y-8', page.portrait && '@3xl:grid-cols-[minmax(0,1fr)_minmax(0,380px)]')}>
        <header>
          <h1 className="pp-name">{page.name}</h1>
          {page.headline ? <p className="pp-headline mt-3">{page.headline}</p> : null}
          <Paragraphs text={summaryOf(page)} className="pp-lead mt-7 max-w-[34em]" />
          <Contact page={page} className="mt-7" />
        </header>
        {page.portrait ? <Pic photo={page.portrait} sizes="(min-width: 768px) 380px, 100vw" eager={eager} className="order-first aspect-[4/5] @3xl:order-none" /> : null}
      </div>
      {first ? <Figure photo={first} sizes="(min-width: 1120px) 1040px, 100vw" className="pp-wide mt-14" /> : null}
      <Sections sections={page.sections} className="mt-14" />
      {rest.length ? <div className={cn('mt-14 grid gap-x-6 gap-y-10', rest.length > 1 && '@2xl:grid-cols-2', rest.length > 2 && '@4xl:grid-cols-3')}>{rest.map((p) => <Figure key={p.url} photo={p} sizes="(min-width: 768px) 520px, 100vw" className={rest.length > 1 ? 'pp-even' : 'pp-wide'} />)}</div> : null}
    </main>
  );
}

/** Overlock and Basting: 1 working column, with pictures between the jobs. */
function Column({ page, eager }: Props) {
  const [first, ...rest] = page.photos;
  return (
    <main className="mx-auto max-w-[860px] px-5 pb-20 pt-8 @3xl:px-10 @3xl:pt-14">
      <header className="pp-top">
        <h1 className="pp-name">{page.name}</h1>
        <div className={cn('mt-5 grid gap-x-8 gap-y-6', page.portrait && '@xl:grid-cols-[200px_minmax(0,1fr)]')}>
          {page.portrait ? <Pic photo={page.portrait} sizes="(min-width: 576px) 200px, 60vw" eager={eager} className="aspect-square w-3/5 @xl:w-full" /> : null}
          <div>
            {page.headline ? <p className="pp-headline">{page.headline}</p> : null}
            <Paragraphs text={summaryOf(page)} className="pp-lead mt-3" />
            <Contact page={page} className="mt-5" />
          </div>
        </div>
      </header>
      {first ? <Figure photo={first} sizes="(min-width: 860px) 780px, 100vw" className="pp-wide mt-12" /> : null}
      <Sections sections={page.sections.slice(0, 2)} className="mt-12" />
      {rest.length ? <div className={cn('my-12 grid gap-6', rest.length > 1 && '@xl:grid-cols-2')}>{rest.map((p) => <Figure key={p.url} photo={p} sizes="(min-width: 576px) 780px, 100vw" className={rest.length > 1 ? 'pp-even' : 'pp-wide'} />)}</div> : null}
      <Sections sections={page.sections.slice(2)} />
    </main>
  );
}

/** Bias and Flat-fell: pictures first, 1 large name, and wide margins. */
function Window({ page, eager }: Props) {
  const [first, ...rest] = page.photos;
  return (
    <main className="pb-20">
      <div className={cn('grid', page.portrait && first && '@3xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]')}>
        {page.portrait ? <Pic photo={page.portrait} sizes="(min-width: 768px) 40vw, 100vw" eager={eager} className={cn(first ? 'aspect-[4/5] @3xl:h-full @3xl:max-h-[640px]' : 'max-h-[70vh]')} /> : null}
        {first ? <Pic photo={first} sizes="(min-width: 768px) 60vw, 100vw" eager={eager} className={cn('hidden aspect-[3/2] @3xl:block @3xl:h-full @3xl:max-h-[640px]', !page.portrait && '!block')} /> : null}
      </div>
      <div className="mx-auto max-w-[1120px] px-5 @3xl:px-10">
        <header className="pt-10 @3xl:pt-14">
          <h1 className="pp-name">{page.name}</h1>
          {page.headline ? <p className="pp-headline mt-2">{page.headline}</p> : null}
          <div className="mt-8 grid gap-x-14 gap-y-6 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)]">
            <Contact page={page} className="content-start @3xl:flex-col" />
            <Paragraphs text={summaryOf(page)} className="pp-lead max-w-[36em]" />
          </div>
        </header>
        {first && page.portrait ? <Figure photo={first} sizes="100vw" className="mt-10 @3xl:hidden" /> : null}
        <Sections sections={page.sections} className="mt-14" />
        {rest.length ? <div className={cn('mt-14 grid gap-x-6 gap-y-10', rest.length > 1 && '@2xl:grid-cols-2')}>{rest.map((p) => <Figure key={p.url} photo={p} sizes="(min-width: 672px) 520px, 100vw" className={rest.length > 1 ? 'pp-even' : 'pp-wide'} />)}</div> : null}
      </div>
    </main>
  );
}
