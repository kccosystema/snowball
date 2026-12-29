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
