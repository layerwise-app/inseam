import { createFileRoute } from '@tanstack/react-router';
import { Maker } from '~/components/maker/Maker';
import { config } from '~/inseam.config';
import { siteUrl } from '~/lib/site';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/')({
  head: () => seo({
    title: `${config.name}: cut 1 resume to fit each job`, description: config.description, path: '/',
    jsonLd: { '@context': 'https://schema.org', '@type': 'WebApplication', name: config.name, url: siteUrl('/'), applicationCategory: 'BusinessApplication', operatingSystem: 'Any', description: config.description }
  }),
  component: Maker
});
