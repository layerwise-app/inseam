import { createFileRoute } from '@tanstack/react-router';
import { env } from 'cloudflare:workers';
import { db } from '~/db';
import { auth } from '~/lib/auth';
import { ownPhotoKey, publicPhotoKey } from '~/server/share';

/**
 * Sends a photo only while its owner's page is on and shows photos. `me` is
 * the signed-in person's own photo, for the preview.
 */
export const Route = createFileRoute('/api/photo/$name/$id')({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const small = new URL(request.url).searchParams.get('size') === 'small';
        const mine = params.name === 'me';
        let key: string | null = null;
        if (mine) {
          const session = await auth.api.getSession({ headers: request.headers });
          if (session) key = await ownPhotoKey(db, session.user.id, params.id, small);
        } else key = await publicPhotoKey(db, params.name, params.id, small);
        const file = key ? await env.STORAGE.get(key).catch(() => null) : null;
        if (!file) return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
        return new Response(file.body, {
          headers: {
            'content-type': file.contentType, 'cache-control': mine ? 'private, max-age=60' : 'public, max-age=300',
            'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'", 'content-disposition': 'inline'
          }
        });
      }
    }
  }
});
