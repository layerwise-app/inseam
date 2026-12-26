import { config } from '~/inseam.config';
import { samplePeople } from '~/samples/index';

const reserved = new Set<string>([...config.reservedNames, ...samplePeople.map((p) => p.id)]);

/**
 * Page names made from a person's name, best first. Empty when the name has no
 * letters an address can hold.
 */
export function nameIdeas(name: string): string[] {
  const { nameMin, nameMax } = config.limits;
  // "Jordan Pike, RN" is Jordan Pike.
  const [first = '', ...after] = name.split(',');
  const words = (after.length && /\S\s+\S/.test(first) ? first : name).toLowerCase()
    .replace(/[ßæœøłđðþ]/g, (c) => plain[c]!).normalize('NFKD').replace(/[\p{M}'’.]/gu, '')
    .split(/[^a-z0-9]+/).filter(Boolean);
  let base = words.join('-');
  if (base.length > nameMax && words.length > 2) base = `${words[0]}-${words.at(-1)}`;
  if (!base) return [];
  if (base.length < nameMin) base += '-page';
  const cut = (end: string) => base.slice(0, nameMax - end.length).replace(/-+$/, '') + end;
  return ['', ...Array.from({ length: 49 }, (_, i) => `-${i + 2}`)].map(cut).filter((n) => !nameProblem(n));
}
const plain: Record<string, string> = { ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', ł: 'l', đ: 'd', ð: 'd', þ: 'th' };

/** Why a page name can't be used, or null. */
export function nameProblem(name: string): string | null {
  const { nameMin, nameMax } = config.limits;
  if (name.length < nameMin || name.length > nameMax) return `Use ${nameMin} to ${nameMax} letters, numbers, or hyphens.`;
  if (!/^[a-z0-9-]+$/.test(name)) return 'Use only letters, numbers, and hyphens.';
  if (/^-|-$|--/.test(name)) return 'Start and end with a letter or number, with single hyphens between.';
  if (reserved.has(name)) return 'That name isn’t available. Try another name.';
  return null;
}
