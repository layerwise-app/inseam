import { createFileRoute } from '@tanstack/react-router';
import { Frame } from '~/components/maker/Maker';
import { PageEditor } from '~/components/PageEditor';
import { Footer, Header } from '~/components/Shell';
import { config } from '~/inseam.config';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/page')({
  head: () => seo({ title: `Personal page, ${config.name}`, noindex: true }),
  component: () => <Frame><Header /><main className="on-mat mat flex-1"><PageEditor /></main><Footer /></Frame>
});
