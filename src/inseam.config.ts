/**
 * The 1 file for the name, colors, fonts, limits, and parts of this template.
 * After changing `fonts.faces`, run `pnpm fonts`.
 */

export type FaceId = keyof typeof faces;

type Face = {
  /** File in `fonts/`. */
  file: string;
  family: string;
  weight: number;
  italic?: boolean;
  /** Fixed positions on a variable font's axes. */
  axes?: Record<string, number>;
};

const face = (f: Face) => f;

/** Type cuts used by the resume styles. Every one is embedded in the PDF. */
const faces = {
  garamond: face({ file: 'EBGaramond.ttf', family: 'EB Garamond', weight: 400, axes: { wght: 420 } }),
  garamondItalic: face({ file: 'EBGaramond-Italic.ttf', family: 'EB Garamond', weight: 400, italic: true, axes: { wght: 420 } }),
  garamondBold: face({ file: 'EBGaramond.ttf', family: 'EB Garamond', weight: 600, axes: { wght: 600 } }),
  barlow: face({ file: 'Barlow-Regular.ttf', family: 'Barlow', weight: 400 }),
  barlowBold: face({ file: 'Barlow-SemiBold.ttf', family: 'Barlow', weight: 600 }),
  barlowNarrow: face({ file: 'BarlowCondensed-SemiBold.ttf', family: 'Barlow Condensed', weight: 600 }),
  barlowNarrowBold: face({ file: 'BarlowCondensed-Bold.ttf', family: 'Barlow Condensed', weight: 700 }),
  vollkorn: face({ file: 'Vollkorn.ttf', family: 'Vollkorn', weight: 400, axes: { wght: 400 } }),
  vollkornItalic: face({ file: 'Vollkorn-Italic.ttf', family: 'Vollkorn', weight: 400, italic: true, axes: { wght: 400 } }),
  vollkornBold: face({ file: 'Vollkorn.ttf', family: 'Vollkorn', weight: 600, axes: { wght: 620 } }),
  mono: face({ file: 'DMMono-Regular.ttf', family: 'DM Mono', weight: 400 }),
  monoBold: face({ file: 'DMMono-Medium.ttf', family: 'DM Mono', weight: 500 }),
  bodoni: face({ file: 'Bodoni.ttf', family: 'Bodoni Moda', weight: 500, axes: { opsz: 40, wght: 480 } }),
  bodoniItalic: face({ file: 'Bodoni-Italic.ttf', family: 'Bodoni Moda', weight: 500, italic: true, axes: { opsz: 16, wght: 500 } }),
  instrument: face({ file: 'InstrumentSans.ttf', family: 'Instrument Sans', weight: 400, axes: { wdth: 100, wght: 400 } }),
  instrumentBold: face({ file: 'InstrumentSans.ttf', family: 'Instrument Sans', weight: 600, axes: { wdth: 100, wght: 600 } }),
  hanken: face({ file: 'HankenGrotesk.ttf', family: 'Hanken Grotesk', weight: 400, axes: { wght: 400 } }),
  hankenBold: face({ file: 'HankenGrotesk.ttf', family: 'Hanken Grotesk', weight: 700, axes: { wght: 700 } }),
  /** Steps in for letters a style's own font doesn't have. */
  fallback: face({ file: 'NotoSans.ttf', family: 'Noto Sans', weight: 400, axes: { wdth: 100, wght: 400 } })
};

export const config = {
  name: 'Inseam',
  tagline: 'Write your working life once. Cut it to fit each job.',
  description:
    'A resume maker and personal page in 1. Keep every line you ever wrote, cut it to fit each job, and get a clean PDF and a small website from the same words.',

  colors: {
    mat: '#1b4a3d',
    matDeep: '#143a30',
    matLine: '#2f6153',
    matText: '#eef5f1',
    matSoft: '#b9d0c7',
    paper: '#ffffff',
    paperSoft: '#f3f5f3',
    rule: '#d5dbd7',
    tape: '#f7c81e',
    chalk: '#1d5fc4',
    chalkPale: '#dce8fa',
    thread: '#14181a',
    threadSoft: '#55605b',
    warn: '#a83217'
  },

  fonts: {
    /** The interface's 1 typeface. */
    ui: { file: 'Archivo.ttf', family: 'Archivo' },
    faces
  },

  limits: {
    /** No resume or letter text is ever set smaller than this, in points. */
    minTypePt: 9,
    maxPages: 2,
    /** The shortest the tape goes, in inches. */
    minTapeIn: 4,
    lineChars: 600,
    letterChars: 6000,
    jobAdChars: 20000,
    lines: 400,
    versions: 40,
    records: 6000,
    importMb: 10,
    photoMb: 10,
    workPhotos: 4,
    /** Months between 2 dated entries before the gap note shows. */
    gapMonths: 6,
    /** Address confirmations and password resets together, for the whole site. */
    emailsPerDay: 40,
    nameMin: 3,
    nameMax: 30
  },

  /** Turn a whole part of the product on or off. */
  parts: {
    letter: true,
    personalPage: true,
    privateLinks: true,
    jobAd: true,
    writingHelp: true,
    wordExport: true
  },

  /** Section headings, in their usual order. Hiring software looks for these words. */
  sections: {
    summary: 'Summary',
    work: 'Experience',
    license: 'Licenses and certifications',
    education: 'Education',
    skills: 'Skills',
    volunteer: 'Volunteer work',
    other: 'More'
  },

  /** Names nobody can take for a personal page. Sample people are added to these. */
  reservedNames: [
    'about', 'account', 'admin', 'administrator', 'api', 'app', 'assets', 'auth',
    'billing', 'blog', 'contact', 'dashboard', 'docs', 'edit', 'editor', 'email',
    'export', 'favicon', 'fonts', 'forgot-password', 'help', 'home', 'images',
    'import', 'inseam', 'index', 'jobs', 'layerwise', 'legal', 'letter', 'link',
    'links', 'login', 'logout', 'mail', 'me', 'new', 'null', 'official', 'page',
    'pages', 'password', 'photo', 'photos', 'pricing', 'privacy', 'profile',
    'public', 'resume', 'resumes', 'robots', 'root', 'sample', 'samples', 'search',
    'security', 'settings', 'share', 'sign-in', 'sign-out', 'sign-up', 'signin',
    'signout', 'signup', 'sitemap', 'staff', 'static', 'status', 'support',
    'system', 'terms', 'test', 'undefined', 'user', 'users', 'www', 'you'
  ]
} as const;

export type SectionKind = keyof typeof config.sections;
export const sectionKinds = Object.keys(config.sections) as SectionKind[];
