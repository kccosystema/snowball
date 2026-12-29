// The name this fork goes by. Upstream is openGym, and its name is in a couple of hundred
// translated strings across every locale pack, keyed by the English text. Rather than rewrite all
// of those keys, the name is swapped where a string is read (lib/i18n-core.ts) and in the few
// places that spell it out themselves. The packs, storage keys, file names and links to the
// upstream project keep "openGym": this is the display name only.
//
// The name is a build setting with HugeAF as its default: VITE_APP_NAME, and VITE_APP_NAME_LEAD
// plus VITE_APP_NAME_TAIL for the wordmark's two halves. The test suite runs under upstream's
// name (vite.config.js `test.env`), since its expectations quote upstream's copy word for word;
// brand.test.ts covers the swap itself. index.html, manifest.json and sw.js are static and say
// HugeAF outright.
// Read one by one and spelled out: Vite and Vitest fill these in where they stand.
const NAME: string | undefined = import.meta.env!.VITE_APP_NAME
const LEAD: string | undefined = import.meta.env!.VITE_APP_NAME_LEAD
const TAIL: string | undefined = import.meta.env!.VITE_APP_NAME_TAIL

export const UPSTREAM = 'openGym'
export const APP_NAME: string = NAME || 'HugeAF'
// The wordmark (components/BrandLogo.jsx, lib/card-draw.js, lib/print-doc.js): the first half in
// the text colour, the second in brand green, as upstream's "open" plus "Gym".
export const NAME_LEAD: string = LEAD || (NAME ? '' : 'Huge')
export const NAME_TAIL: string = TAIL || (NAME ? NAME : 'AF')

/** `s` with upstream's name replaced by `name` (this build's, unless told otherwise). */
export const brand = (s: string, name: string = APP_NAME): string =>
  (name !== UPSTREAM && typeof s === 'string' && s.includes(UPSTREAM) ? s.replaceAll(UPSTREAM, name) : s)

/** True when this build goes by a name of its own: upstream's site, links and asks then stay out of sight. */
export const REBRANDED: boolean = APP_NAME !== UPSTREAM
/** The site printed on share cards and printouts: upstream's own, and nothing under another name. */
export const SITE: string = REBRANDED ? '' : 'opengym.ch'
/** The start of every file the app hands out ("hugeaf-backup-2026-01-01.json"). Importing reads the contents, never the name. */
export const FILE_SLUG: string = APP_NAME.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'app'
/** Where this build's source is (AGPL: whoever uses the app can get its code). */
export const SOURCE_URL: string = import.meta.env!.VITE_SOURCE_URL || (REBRANDED ? 'https://github.com/kccosystema/snowball/tree/claude/loving-clarke-s0lahw' : 'https://github.com/DuarteSantos8/openGym')
/** The third-party notices beside that source (NOTICE.md). */
export const NOTICE_URL: string = SOURCE_URL.includes('/tree/') ? SOURCE_URL.replace('/tree/', '/blob/') + '/NOTICE.md' : SOURCE_URL + '/blob/main/NOTICE.md'
