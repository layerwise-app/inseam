import { config } from '~/inseam.config';
import { samplePeople } from '~/samples/index';

const reserved = new Set<string>([...config.reservedNames, ...samplePeople.map((p) => p.id)]);

/** Why a page name can't be used, or null. */
export function nameProblem(name: string): string | null {
  const { nameMin, nameMax } = config.limits;
  if (name.length < nameMin || name.length > nameMax) return `Use ${nameMin} to ${nameMax} letters, numbers, or hyphens.`;
  if (!/^[a-z0-9-]+$/.test(name)) return 'Use only letters, numbers, and hyphens.';
  if (/^-|-$|--/.test(name)) return 'Start and end with a letter or number, with single hyphens between.';
  if (reserved.has(name)) return 'That name isn’t available. Try another name.';
  return null;
}
