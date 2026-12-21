# Development verification and release gates

**Status: blocked — not authorized to label incomplete work a production release.** Target: 0.1.0.

The initial repository baseline contained only README and MIT license, publicly accessible, with no release. The development branch is a foundation, not a tagged or published marketplace release.

## Evidence
- Authoritative shared standards version 1.6.0 / ac0b15d1a8a7c7b00df5b00d4ad7415c7c13938f retrieved and reviewed.
- Original two approved artwork PNGs retrieved from originating conversation's saved files, visually confirmed light and dark, original hashes recorded. Optimized theme and brand PNG derivatives. No changes to mascot design.
- Foxy FM OG color/gradient/radius/typography tokens verified against original export without distributing personal data. Current Foxy FM implementation, legacy journal and roadmap reviewed. Semper Sentinel/Bubble/Maxi/Floating Nav Bar references inspected. 
- Installed Genius Lyrics action schema and Alexa command implementation inspected read-only. Marketplace 2026.12.2 was running, GitHub connected, first-run warning not accepted, Crescendo absent.
- 21 pure Python tests passed locally (session accounting, pause/resume, seeking/repeat, deduplication, independent concurrent playback, restart interruption, search/export/retention, idempotent legacy import, SQLite backup/integrity, synthetic concurrent consumers, 10,000 history rows, volume modes, fixed volume, Echo and artwork checks).
- Python compilation and JavaScript parse checks. Version/asset hash and package verification script included.

## Unverified or incomplete

- Home Assistant Core isn't installed in the selected execution environment; actual setup/reload, service registration, registry rename/reuse, permissions, API regression, storage/backup migrations, dashboard API round trip and actual hardware commands must be tested in a HA integration fixture and authorized test installation.
- The local Chromium executable wrapper is present but its browser binary and Playwright browser are missing. Browser tests and screenshot capture are provided but could not run locally. Need actual render and inspection (Lenovo M9, iPhone, desktop, all views, typography and button behavior) before release; screenshots may not be represented as completed.
- Run a populated integration test across restart, migration and unload. Verify automatic player visibility/discovery, pause timeout, focus timeout, command rate limiting, group joins/leaves, database schema upgrades, backup restore and clean installation. Targeted registry state lookup and media-only UI refresh are implemented; further load and identity validation remain pending.
- Shared engine requires independent packaging and complete lifecycle/ownership arbitration with a representative second HA consumer. Current code provides a versioned in-process contract and tested pure consumer API, not actual Foxy FM adoption. Further group deduplication on evolving membership and history restart continuity validation remain necessary.
- Existing native group handling, volume modes and logical system routing need device-level tests; detected grouping is conservative but cannot prove actual synchronization. Native group master path and preset favorites are still incomplete.
- Music Assistant queue view only in this snapshot; supported queue selection/reorder/removal and other integration adapters not completed. No universal queue engine was added.
- Lyrics plain text only; integration call and stale lyric handling need test. Echo command submission and group capability need live verification. Full-screen presentation uses a large dialog, not actual OS full-screen.
- Dashboard setup currently registers a native sidebar panel; the dedicated Lovelace dashboard is installed explicitly via the application. Automatic dedicated dashboard installation during config flow, safe update recovery on all failure paths, and Floating Nav Bar embedded compatibility remain unverified.
- More refined artwork crossfades, progress/volume synchronization while editing, persistent focus policy, compact-card layout refinements and accessibility validation are outstanding. Do not claim all features have passed.
- No live installation/update through Marketplace was performed (HA connector is read-only and app not released). No tag, release, or default catalog submission should be made until all required checks and gaps are resolved.

## Next steps
Finish remaining adapters/feature and lifecycle tests; execute browser test and inspect screens; verify no secrets or personal identifiers; perform real isolated HA installation and restart, verify actions and dashboard safety, then conduct user-authorized HACS custom repository installation/update. Only after acceptance, tag the reviewed commit v0.1.0 and publish Crescendo 0.1.0. Verify the manifest/UI/Marketplace version and release assets.
