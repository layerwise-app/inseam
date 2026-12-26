import type { ResumeStyle } from '~/engine/types';
import { basting } from './basting';
import { bias } from './bias';
import { fell } from './fell';
import { overlock } from './overlock';
import { placket } from './placket';
import { selvage } from './selvage';

/** Every style, in the order people see them. Add yours here. */
export const resumeStyles: ResumeStyle[] = [selvage, overlock, placket, basting, bias, fell];

export const getStyle = (id: string | undefined): ResumeStyle =>
  resumeStyles.find((s) => s.id === id) ?? resumeStyles[0]!;
