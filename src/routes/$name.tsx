import { createFileRoute, notFound } from '@tanstack/react-router';
import { Footer } from '~/components/Shell';
import { PersonalPage } from '~/components/PersonalPage';
import { getPublicPage } from '~/lib/inseam.functions';
import { siteUrl } from '~/lib/site';
import { getSample } from '~/samples/index';
import { toList } from '~/model/workspace';
import { publicPage } from '~/server/page-view';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/$name')({
  loader: async ({ params }) => {
    const name = params.name.toLowerCase();
    const sample = getSample(name);
    if (sample) {
      const page = publicPage(toList(sample), (id, size) => { const src = sample.photo[id]!.src; return size === 'small' ? src.replace(/\.webp$/, '-small.webp') : src; });
      return { page: { ...page, card: `/samples/${name}-card.jpg` }, sample: true };
    }
    const page = await getPublicPage({ data: { name } });
    if (!page) throw notFound();
    return { page, sample: false };
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) return seo({ title: 'Nothing here', noindex: true });
    const { page } = loaderData;
    const job = page.sections.find((s) => s.kind === 'work')?.entries.find((e) => e.end === 'present');
    const description = (page.intro || [page.headline, page.city].filter(Boolean).join(', ') || `${page.name}’s page`).replace(/\s+/g, ' ').slice(0, 155);
    return seo({
      title: page.headline ? `${page.name}, ${page.headline}`.slice(0, 70) : page.name, description, path: `/${params.name.toLowerCase()}`,
      ...(page.card ? { image: page.card, imageAlt: `${page.name}${page.headline ? `, ${page.headline}` : ''}` } : {}),
      noindex: !page.searchable,
      jsonLd: {
        '@context': 'https://schema.org', '@type': 'Person', name: page.name, url: siteUrl(`/${params.name.toLowerCase()}`),
        ...(page.headline ? { jobTitle: page.headline } : {}), ...(page.intro ? { description: page.intro } : {}),
        ...(page.portrait ? { image: siteUrl(page.portrait.url) } : {}), ...(page.links.length ? { sameAs: page.links.map((l) => l.url) } : {}),
        ...(page.city || page.street ? { address: { '@type': 'PostalAddress', ...(page.city ? { addressLocality: page.city } : {}), ...(page.street ? { streetAddress: page.street } : {}) } } : {}),
        ...(page.email ? { email: page.email } : {}), ...(page.phone ? { telephone: page.phone } : {}), ...(job?.org ? { worksFor: { '@type': 'Organization', name: job.org } } : {})
      }
    });
  },
  component: PublicPageRoute
});

function PublicPageRoute() {
  const { page, sample } = Route.useLoaderData();
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      {sample ? <p className="on-paper border-b border-rule px-5 py-2 text-[14px] text-thread">A made-up person, here to show what a page looks like. <a href="/page" className="link">Make yours</a></p> : null}
      <div className="flex-1"><PersonalPage page={page} /></div>
      <Footer tone="paper" />
    </div>
  );
}
