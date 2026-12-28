# Verification record

28 December 2026 · version 0.1.0.

- `npm run check` passed: strict TypeScript, six observer tests, builds, freshly installed ESM and CommonJS consumers, declaration consumption and standalone browser build.
- Tests cover summaries, payload-free exports, code normalization, retention limits, frozen snapshots, subscriber isolation, invalid input, clearing and stalled observations.
- The standalone demo installs a freshly packed tarball into generated `.demo/`, without a source alias.
- In-app browser checks exercised queue → sending → failed → sending → succeeded and inspected the safe report. The export uses `operation-1`, not the original ID. No console warnings/errors were observed.
- Initial core-observer coverage measured 100% of lines and 94.33% of branches. This is not complete browser/React adapter coverage or proof of correctness.
- npm audit reported zero known vulnerabilities. Core has no runtime dependencies; React is an optional peer for `/react`.

Independent source review did not execute tests. Local checks used Node 24/Windows; Node 22 and 24/Linux checks are defined in CI and are reported separately.

No npm registry publication has been performed. The library is source-distributed with a locally built tarball. Counts describe retained observations, and reports still contain timestamps and retry patterns. Review them before sharing.
