<p align="center"><img src="artwork/crescendo-icon-light.png" alt="Crescendo conductor fox" width="190"></p>

# Crescendo
**Whole home media player orchestration**

Target version: 0.3.0

## Crescendo 0.3.0 — navigation and interface reliability

Update through the existing HACS custom repository, restart Home Assistant and reload the application. Back up first. An existing recognized Crescendo dashboard is retained; the application uses its route rather than creating another dashboard.

- Active/All players and category filters, independent pinning and focus, browser-scoped interface continuity.
- Compact borderless controls, nested artwork and lyrics navigation, coordinated native and internal routes.
- Master mixer previews locally during dragging and commits the final requested volume on release.
- Live appearance previews, artwork-derived gradients and automatic fallback; Genius association is automatic with a conditional manual fallback.
- Existing settings, playlists, playback history and artwork retained; obsolete appearance settings migrate non-destructively.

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
- Native sidebar application with independently addressable views; configuration backups.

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
10. Complete the configuration flow. Open the Crescendo sidebar, choose Settings → Players → Select players, confirm the selection and save.

Follow the [HACS custom repository guide](https://www.hacs.dev/docs/faq/custom_repositories/). Ordinary public repository access requires no additional repository token or invitation. The normal Marketplace/HACS platform setup still applies. The live installation/update path remains an owner acceptance check.

## Configuration and operation

Open the sidebar and select Settings. Use Select players to enroll several players at once, then set independent main-page and whole-house mixer participation. Arrange players by dragging or using the up/down buttons. Choose a global or per-player coordinated Card appearance, with a preview. Compact thumbtacks pin players; the expanded popup thumbtack independently focuses them. Artwork and lyrics expand within the player popup and return to its controls.

Create logical systems by assigning metadata/transport, volume and power roles. Create and explicitly apply group presets; incompatible integrations may not group. Matching playback is only a display association. Mixer volume is cache-first: missing supported values are refreshed selectively using Home Assistant, with two concurrent requests, a five-minute per-player cooldown and timeouts. Unknown values are not zero and do not contribute to the master. Use the manual refresh icon if needed. Fixed volume and unsupported are distinct.

History loads recent records automatically; filters apply across stored records, CSV export remains available, deletion is in record menus, and Clear history is in Settings. New history artwork is captured from the current native media-player image API, checked against playback identity, deduplicated and bounded to 64 MiB. Missing, expired or unavailable images use fallback artwork; old transient URLs are not reused as historical covers.

Crescendo supports the native panel at `/crescendo` and existing five-view Crescendo dashboards at `/crescendo-media`; links to `/crescendo/players`, `/crescendo/mixer`, `/crescendo/history` and `/crescendo/settings` remain supported. The old Lovelace installer is removed; recognized existing dashboards are retained and their sidebar title is updated through Home Assistant by an administrator. Other dashboards are never modified or deleted. Standalone cards remain on the roadmap.

Genius Lyrics is optional. [Install Genius Lyrics](https://github.com/robert-alfaro/genius-lyrics) as a custom integration, restart and configure it to monitor the relevant player. Crescendo uses the live monitored entity reference from Genius 0.3.x when available, otherwise prompts for a registry-backed manual sensor override.

See the [user and troubleshooting guide](docs/USER-GUIDE.md), [architecture](docs/ARCHITECTURE.md), [history decision record](docs/HISTORY-ADR.md), [Foxy FM adoption plan](docs/FOXY-FM-ADOPTION.md), and [verification gates](docs/RELEASE-READINESS.md).

## Updating

Review release notes, make a Home Assistant backup and preserve existing Crescendo configuration/history. Download updates from the same custom repository and restart HA as prompted. Confirm the displayed manifest version and release version match, and verify playback history and player selections remain intact. Do not submit this repository to the default catalog.

## Screenshots

Actual rendered application using synthetic media fixtures (not private household data or physical-device screenshots).

<details><summary>Desktop light theme</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.3.0/desktop-light.png" width="800" alt="Desktop light theme"></details>
<details><summary>Mobile compact cards</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.3.0/mobile.png" width="390" alt="Mobile compact cards"></details>
<details><summary>Selected player settings</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.3.0/settings-mobile.png" width="390" alt="Selected player settings"></details>
<details><summary>Player selection</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.3.0/chromium-enroll.png" width="500" alt="Player selection"></details>
<details><summary>Expanded player</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.3.0/chromium-expanded-player.png" width="500" alt="Expanded player"></details>
<details><summary>Mobile expanded controls</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.3.0/chromium-mobile-expanded.png" width="390" alt="Mobile expanded player"></details>
<details><summary>Live appearance preview</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.3.0/chromium-appearance-preview.png" width="500" alt="Appearance preview"></details>
<details><summary>Artwork expansion</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.3.0/chromium-art-expanded.png" width="500" alt="Artwork expansion"></details>
<details><summary>Mobile console mixer</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.3.0/mobile-mixer.png" width="390" alt="Mobile console mixer"></details>
<details><summary>WebKit mobile mixer</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.3.0/webkit-mobile-mixer.png" width="390" alt="WebKit mobile mixer"></details>
<details><summary>Mobile artwork-led history</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.3.0/mobile-history.png" width="390" alt="Mobile artwork-led history"></details>

## Known limitations

Media-player features vary by upstream integration. Generic HA does not define a universal queue editing API. Music Assistant queue operations are enabled only when the provider exposes the necessary actions/SDK. Reorder relies on the installed Music Assistant client move operation; unsupported integrations remain read-only or hide queue controls. Plain lyrics require an associated Genius Lyrics sensor; automatic association depends on the provider exposing its live monitored player; no fabricated lyric timing is used. External artwork palettes depend on browser image access. Inferred groups can be ambiguous and do not perform transport synchronization. Unobserved downtime is never counted as listening.

## Credits and licenses

Project and mascot: Dan Upshaw. Crescendo is MIT licensed.
- [Foxy FM](https://github.com/danupshaw/Foxy-FM) — design heritage; design heritage.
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
