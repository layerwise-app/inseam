import type { Workspace } from '~/model/workspace';
import { buildSample } from './build';
import { desmondFalk } from './desmond-falk';
import { lenaPhan } from './lena-phan';
import { renataBoykin } from './renata-boykin';
import type { SamplePerson } from './types';

/** The sample people, in order. The first is on the landing page. */
export const samplePeople: SamplePerson[] = [renataBoykin, desmondFalk, lenaPhan];
export const defaultSample = samplePeople[0]!;

const built = new Map<string, Workspace>();
export function getSample(id: string): Workspace | undefined {
  const person = samplePeople.find((p) => p.id === id);
  if (!person) return undefined;
  if (!built.has(id)) built.set(id, buildSample(person));
  return built.get(id);
}
