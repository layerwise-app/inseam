import { createFileRoute } from '@tanstack/react-router';
import { Importer } from '~/components/Importer';
import { Frame } from '~/components/maker/Maker';
import { Footer, Header } from '~/components/Shell';
import { config } from '~/inseam.config';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/import')({
  head: () => seo({ title: `Bring in a resume, ${config.name}`, noindex: true }),
  component: () => <Frame><Header /><main className="on-mat mat flex-1"><Importer /></main><Footer /></Frame>
});
