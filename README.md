<p align="center"><img src="artwork/crescendo-icon-light.png" alt="Crescendo conductor fox" width="190"></p>

# Crescendo
**Whole-home media orchestration**

Target version: 0.1.0

## Crescendo 0.1.0 — initial owner-testing release

**First installation:** add the public repository to HACS/Marketplace as an Integration, download 0.1.0, restart Home Assistant, and add Crescendo in Devices & services.

- Registry-backed media player selection, playback controls, logical systems, groups and whole-home volume mixer.
- Music Assistant queue selection, removal and reordering when the installed provider exposes the required capabilities; group presets can start a saved Music Assistant favorite.
- Private SQLite playback history with filtering, CSV export, retention and shared collector lifecycle. Foxy FM is unchanged.
- Dedicated native sidebar plus automatic creation of a dedicated Lovelace dashboard on first open, if its path is unused and Lovelace storage resources are supported. Manual installation/recovery remains available.
- Original approved light/dark fox artwork and local appearance settings.

**Validation status:** intended for hands-on owner testing, not a claim of production or physical-device certification. Queue, favorite, Echo, Genius, native groups, Home Assistant Companion App, Floating Nav Bar and live Marketplace install/update behavior must still be confirmed on the target installation. No default catalog submission.

Crescendo is a central control surface for existing Home Assistant media players. Bring music, television, receivers and whole-home audio together, see what is playing, control compatible players, and keep a private listening and viewing journal. Crescendo complements Music Assistant rather than competing with it.

## What Crescendo Does — and Does Not Do

| Crescendo does | Crescendo does not |
|---|---|
| Monitor media playback throughout the home | Host or manage a music library |
| Control existing media players | Operate as a streaming server |
| Recognize and consolidate multiroom playback | Implement its own audio synchronization protocol |
| Provide individual and whole-home volume controls | Manage streaming service accounts |
| Display and manage supported existing playback queues | Create a universal playback queue engine |
| Display artwork, media information and lyrics | Function as a music discovery platform |
| Maintain searchable playback history | Manage music collections |
| Control supported native speaker groups | Implement its own audio transport protocol |
| Replay previously played media when supported | Replace Music Assistant |

Crescendo excludes sleep timers, bass/treble, equalizers, audio processing, music library browsing and discovery, and independent streaming infrastructure.

## Features

- Compact horizontal cards, expanded player controls, manually focused presentation and full-screen artwork or lyrics.
- Persistent player selection, categories, room filtering, logical entertainment systems and speaker presets.
- Light and dark Foxy FM-inspired themes, artwork-mode options and configurable density.
- Capability-aware transport, volume, mute, progress in expanded/focused views, source and repeat.
- Multiroom presentation and native grouping; detected shared playback never triggers grouping or synchronization.
- Whole-home mixer with vertical faders and relative, proportional or equal master adjustments.
- Local versioned SQLite playback journal with filters, retention, CSV, record deletion and supported replay.
- Optional existing Genius Lyrics and Alexa Media Player integration support.
- Dedicated sidebar and managed Lovelace view installation; configuration backups.

## Requirements and installation

- Home Assistant 2025.12 or later is the minimum declared version.
- Marketplace/HACS installed and functioning; an administrator completes configuration.
- At least one registry-backed media player already installed in Home Assistant.
- Genius Lyrics, Alexa Media Player and Music Assistant are optional. Crescendo does not install or authenticate them.

The repository is public, but intentionally not submitted to the default HACS catalog.

1. Open HACS/Marketplace in Home Assistant.
2. Open the three-dot menu and choose **Custom repositories**.
3. Enter `https://github.com/danupshaw/Crescendo-Mix-Maestro`.
4. Select **Integration** as the repository category.
5. Add the repository.
6. Locate Crescendo and download the latest numbered release (not a development branch).
7. Restart Home Assistant when requested.
8. Navigate to **Settings → Devices & services → Add integration**.
9. Search for **Crescendo**.
10. Complete the configuration flow. Open the Crescendo sidebar, select your players, and save. First opening attempts to create the dedicated Lovelace dashboard if its path is free; manual install and recovery are available under Settings → Dashboard installation.

Follow the [HACS custom repository guide](https://www.hacs.dev/docs/faq/custom_repositories/). Ordinary public repository access requires no additional repository token or invitation. The normal Marketplace/HACS platform setup still applies. The live installation/update path remains an owner acceptance check.

## Configuration and operation

Open the sidebar and select Settings. Expand Players, select participating entities, and optionally set names, categories, order, pinned status, volume limits and appearance overrides. Save changes. Select a player from the persistent search box even if it is idle; a compact card opens expanded controls. Focus is manual. History collection can be disabled separately.

Create logical systems by assigning metadata/transport, volume and power roles. Create and explicitly apply group presets; incompatible integrations may not group. Matching playback is only a display association. Use mixer controls for adjustable devices; fixed-volume and unavailable players cannot be sent unsupported absolute-volume commands.

The proposed dedicated dashboard path is `/crescendo-media` (HA storage dashboard paths require a hyphen). Views are players, mixer, history, settings and credits. Settings are local to your HA instance rather than the browser.

See the [user and troubleshooting guide](docs/USER-GUIDE.md), [architecture](docs/ARCHITECTURE.md), [history decision record](docs/HISTORY-ADR.md), [Foxy FM adoption plan](docs/FOXY-FM-ADOPTION.md), and [verification gates](docs/RELEASE-READINESS.md).

## Updating

Review release notes, make a Home Assistant backup and preserve existing Crescendo configuration/history. Download updates from the same custom repository and restart HA as prompted. Confirm the displayed manifest version and release version match, and verify playback history and player selections remain intact. Do not submit this repository to the default catalog.

## Screenshots

Synthetic browser fixtures are in `tests/demo.html`; verification workflow artifacts contain screenshots. All demo names and artwork are fictional. No household-specific screenshots or private playback history are included.

## Known limitations

Media-player features vary by upstream integration. Generic HA does not define a universal queue editing API. Music Assistant queue operations are enabled only when the provider exposes the necessary actions/SDK. Reorder relies on the installed Music Assistant client move operation; unsupported integrations remain read-only or hide queue controls. Plain lyrics require an associated Genius Lyrics sensor; no fabricated lyric timing is used. External artwork palettes depend on browser image access. Inferred groups can be ambiguous and do not perform transport synchronization. Unobserved downtime is never counted as listening.

## Credits and licenses

Project and mascot: Dan Upshaw. Crescendo is MIT licensed.
- [Foxy FM](https://github.com/danupshaw/Foxy-FM) — design heritage; historical private source inspected only for design tokens and architecture, not redistributed.
- [Semper Sentinel](https://github.com/danupshaw/Semper-Sentinel) — discovery, panel and configuration inspiration.
- [Bubble Card](https://github.com/Clooos/Bubble-Card) by Clooos — artwork visual inspiration (MIT).
- [Maxi Media Player](https://github.com/punxaphil/maxi-media-player) — media grouping/queue inspiration (Apache-2.0).
- [Floating Nav Bar](https://github.com/danupshaw/Floating-Nav-Bar) — navigation interoperability.
- [Genius Lyrics](https://github.com/robert-alfaro/genius-lyrics) by Robert Alfaro — optional provider integration (MIT); lyrics are provided by Genius.
- [Alexa Media Player](https://github.com/alandtse/alexa_media_player) — optional custom media command route.
- [Lucide](https://lucide.dev) — actual bundled vector icons; see local [license](custom_components/crescendo/frontend/LUCIDE-LICENSE.txt).
- [Playwrite AU SA](https://github.com/TypeTogether/Playwrite) — bundled font; see local [OFL](custom_components/crescendo/frontend/OFL.txt).
- [Home Assistant](https://www.home-assistant.io) — platform and supported media-player actions.

Reference code was studied, not copied, except the explicitly bundled Lucide SVG icon paths and Playwrite font. See [notices](NOTICE.md).

## Roadmap

After live owner acceptance, prepare Foxy FM adoption of the shared history engine, optional shared artwork/palette/lyrics infrastructure and standalone Crescendo Player, Active Players, Mixer, History, Group and Lyrics Lovelace cards. No future version numbers are assigned.

## ⚠️ Disclaimer, Warranty, and Support

Software is provided without warranty. Users are responsible for their installation, backups and recovery. Support is voluntary and best-effort. Bug reports are welcome, but no response, resolution or timetable is guaranteed.

— Dan Upshaw
