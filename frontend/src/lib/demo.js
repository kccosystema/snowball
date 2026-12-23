// Demo build (VITE_DEMO=1) — what runs on the GitHub Pages deployment.
//
// Pages can only serve static files, so there is no API: passkey sign-in, per-profile sync
// and the admin dashboard all need the Node backend and are simply not part of a demo build.
// The app therefore stays in guest mode (everything in localStorage) and boots with a seeded
// example history (demoSeed.js), so the charts, heatmap, streaks and "last time you lifted…"
// pre-fills have something to show instead of an empty shell.
//
// Only these three constants are shared with normal builds: Vite replaces VITE_DEMO at build
// time, so the demo-only UI folds away and the seed generator — imported dynamically — never
// lands in a self-hosted bundle.
export const DEMO = import.meta.env.VITE_DEMO === '1'
// Standalone build (VITE_STANDALONE=1): static hosting with no API, like the demo, but for real
// use. It boots straight into the local guest profile with the person's own (empty) data: no
// example seed, no demo wording, and nothing that would need the server is offered.
export const STANDALONE = import.meta.env.VITE_STANDALONE === '1'
// Either way there is no backend behind this build.
export const SERVERLESS = DEMO || STANDALONE
export const DEMO_SEEDED = 'gym_demo_seeded_v1'
export const REPO = 'https://gitlab.com/DuarteSantos8/opengym'
