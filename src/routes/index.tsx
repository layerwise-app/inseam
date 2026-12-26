import { createFileRoute } from '@tanstack/react-router';
import { Maker } from '~/components/maker/Maker';
import { config } from '~/inseam.config';
import { isTab, type MakerTab } from '~/lib/back';
import { siteUrl } from '~/lib/site';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/')({
  validateSearch: (s: Record<string, unknown>): { tab?: MakerTab } => (isTab(s.tab) ? { tab: s.tab } : {}),
  head: () => seo({
    title: `${config.name}: cut 1 resume to fit each job`, description: config.description, path: '/',
    jsonLd: { '@context': 'https://schema.org', '@type': 'WebApplication', name: config.name, url: siteUrl('/'), applicationCategory: 'BusinessApplication', operatingSystem: 'Any', description: config.description }
  }),
  component: Maker
});
