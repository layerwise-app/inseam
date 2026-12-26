/**
 * Where somebody goes after signing in or making an account. Only the places
 * listed here work, so a link can't send anybody to another site.
 */
export const makerTabs = ['page', 'lines', 'tray', 'job', 'style', 'sent'] as const;
export type MakerTab = (typeof makerTabs)[number];

const places = {
  resume: { to: '/' }, letter: { to: '/letter' }, page: { to: '/page' }, import: { to: '/import' }, account: { to: '/dashboard' },
  lines: { to: '/', search: { tab: 'lines' } }, tray: { to: '/', search: { tab: 'tray' } }, job: { to: '/', search: { tab: 'job' } },
  style: { to: '/', search: { tab: 'style' } }, sent: { to: '/', search: { tab: 'sent' } }
} as const;
export type Back = keyof typeof places;

export const isTab = (v: unknown): v is MakerTab => makerTabs.includes(v as MakerTab);
/** Reads `?back=` and drops anything that isn't a place in the app. */
export const readBack = (search: Record<string, unknown>): { back?: Back } =>
  typeof search.back === 'string' && Object.hasOwn(places, search.back) ? { back: search.back as Back } : {};
export const placeOf = (back: Back) => places[back];

/** The place a path stands for. */
export const backFrom = (path: string): Back =>
  (Object.keys(places) as Back[]).find((k) => places[k].to === path) ?? 'resume';

/** Said on the sign-in and sign-up sheets, so nobody wonders where they'll land. */
export const backWords: Partial<Record<Back, string>> = {
  page: 'Then you’re back at your personal page.', sent: 'Then you’re back at your sent copies.'
};
