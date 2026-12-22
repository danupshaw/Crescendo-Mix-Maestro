<p align="center"><img src="artwork/crescendo-icon-light.png" alt="Crescendo conductor fox" width="190"></p>

# Crescendo
**Whole home media player orchestration**

Target version: 0.5.0

## Crescendo 0.5.0 — coordinated groups, mixer and navigation integration

Back up, update through the existing HACS custom repository, restart Home Assistant and reload the frontend. Dashboard launchers use `/crescendo_static/crescendo.js?v=0.5.0`.

- Crescendo Groups consolidate confirmed matching playback without synchronizing devices; individual member controls remain accessible. The mixer filters individual channels by group, category or area.
- Manual refresh bypasses the automatic cooldown, joins in-flight requests, waits for fresh Home Assistant reports, and distinguishes unavailable, unknown, last-known and failed retrieval. No volume-setting command is used for discovery.
- Up to two focused players, direct artwork expansion, compact filter toolbar, and non-disruptive selection lists.
- Optional top and bottom Navigation Bar Card Integration, with independent manual clearance and installed Floating Nav Bar reference YAML. Both disabled by default.
- Persistent scroll, contextual action, nested popup and unsaved Settings state.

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
- Persistent player selection, categories, room filtering, Crescendo Groups.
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

Open the sidebar and select Settings. Use Select players to enroll several players at once, then set independent main-page and whole-house mixer participation. Arrange players by dragging or using the up/down buttons. Choose a global or per-player coordinated Card appearance, with a preview. Compact and expanded thumbtacks toggle focus; the compact expand icon opens controls without changing focus. Use Keep visible when inactive in player settings for independent pinning. Artwork and lyrics expand within the player popup and return to its controls.

Create Crescendo Groups in Settings. Group cards consolidate only confirmed matching playback across all visible members; different content, mixed status or unavailable members dissolve the group. Overlaps use saved group order. Use the layers icon to control individual members. Mixer filters control only displayed eligible channels, independent of playback alignment. Manual refresh does not inherit the five-minute automatic cooldown; repeated manual requests are limited to one per 15 seconds per player. Home Assistant may republish cached volume or omit idle Echo volume entirely. Crescendo cannot guarantee a fresh hardware reading; last-known and unknown values are excluded from master calculations. See [navigation hosting and group behavior](docs/V0.5-GUIDE.md).

History loads recent records automatically; filters apply across stored records, CSV export remains available, deletion is in record menus, and Clear history is in Settings. New history artwork is captured from the current native media-player image API, checked against playback identity, deduplicated and bounded to 64 MiB. Missing, expired or unavailable images use fallback artwork; old transient URLs are not reused as historical covers.

Crescendo supports the native panel at `/crescendo` and existing five-view Crescendo dashboards at `/crescendo-media`; links to `/crescendo/players`, `/crescendo/mixer`, `/crescendo/history` and `/crescendo/settings` remain supported. The old Lovelace installer is removed; recognized existing dashboards are retained and their sidebar title is updated through Home Assistant by an administrator. Other dashboards are never modified or deleted. Standalone cards remain on the roadmap.

Genius Lyrics is optional. [Install Genius Lyrics](https://github.com/robert-alfaro/genius-lyrics) as a custom integration, restart and configure it to monitor the relevant player. Crescendo uses the live monitored entity reference from Genius 0.3.x when available, otherwise prompts for a registry-backed manual sensor override.

See the [user and troubleshooting guide](docs/USER-GUIDE.md), [architecture](docs/ARCHITECTURE.md), [history decision record](docs/HISTORY-ADR.md), [Foxy FM adoption plan](docs/FOXY-FM-ADOPTION.md), and [verification gates](docs/RELEASE-READINESS.md).

## Updating

Review release notes, make a Home Assistant backup and preserve existing Crescendo configuration/history. Download updates from the same custom repository and restart HA as prompted. Confirm the displayed manifest version and release version match, and verify playback history and player selections remain intact. Do not submit this repository to the default catalog.

## Screenshots (0.5.0)

Actual rendered application using synthetic media fixtures (not private household data or physical-device screenshots).

<details><summary>Desktop light theme</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.5.0/desktop-light.png" width="800" alt="Desktop light theme"></details>
<details><summary>Mobile compact cards</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.5.0/mobile.png" width="390" alt="Mobile compact cards"></details>
<details><summary>Selected player settings</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.5.0/settings-mobile.png" width="390" alt="Selected player settings"></details>
<details><summary>Player selection</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.5.0/chromium-enroll.png" width="500" alt="Player selection"></details>
<details><summary>Expanded player</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.5.0/chromium-expanded-player.png" width="500" alt="Expanded player"></details>
<details><summary>Mobile expanded controls</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.5.0/chromium-mobile-expanded.png" width="390" alt="Mobile expanded player"></details>
<details><summary>Live appearance preview</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.5.0/chromium-appearance-preview.png" width="500" alt="Appearance preview"></details>
<details><summary>Artwork expansion</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.5.0/chromium-art-expanded.png" width="500" alt="Artwork expansion"></details>
<details><summary>Mobile console mixer</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.5.0/mobile-mixer.png" width="390" alt="Mobile console mixer"></details>
<details><summary>WebKit mobile mixer</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.5.0/webkit-mobile-mixer.png" width="390" alt="WebKit mobile mixer"></details>
<details><summary>Crescendo Group editor</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.5.0/chromium-group-editor.png" width="390" alt="Crescendo Group editor"></details>
<details><summary>Mobile artwork-led history</summary><img src="https://github.com/danupshaw/Crescendo-Mix-Maestro/releases/download/v0.5.0/mobile-history.png" width="390" alt="Mobile artwork-led history"></details>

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

## Dashboard integration

After installing or updating Crescendo, register a **JavaScript module** resource in Home Assistant Settings → Dashboards → Resources (advanced mode may be required):

```
/crescendo_static/crescendo.js?v=0.5.0
```

If a Crescendo resource already exists, update its URL rather than creating a duplicate. Reload the dashboard. Add a manual card using either configuration:

```yaml
type: custom:crescendo-launcher
popup: mixer
```

```yaml
type: custom:crescendo-launcher
popup: active
```

An optional `name` customizes the launcher label. The launcher opens a native browser dialog using Crescendo's actual presentation components. It does not change the dashboard route or create entities. Close lyrics/artwork to return to player controls, then close the player to return to the original popup.

**Bubble Card:** add a Crescendo launcher as a normal card inside your existing Bubble Card popup stack, for example:

```yaml
type: vertical-stack
cards:
  - type: custom:bubble-card
    card_type: pop-up
    hash: '#crescendo-mixer'
  - type: custom:crescendo-launcher
    popup: mixer
```

For Active Players use `#crescendo-active` and `popup: active`. Bubble Card is optional; Crescendo manages its own nested dialogs. Actual interoperability depends on the installed Bubble Card version.

**Frontend integration contract:** with the module and a launcher supplying the current Home Assistant context on the dashboard, dispatch a bubbling/composed `ll-custom` event with detail `{crescendo: {popup: "mixer"}}` (or `"active"`). This matches the custom-event payload contract; Floating Nav Bar's current action editor does not expose a generic custom-event action. Its future adapter can dispatch this event instead of navigating. No Floating Nav Bar changes are included.

## Organizing players and editing settings

The Active/All pill cycles modes; the category/area and speaker group selectors are view filters, not grouping commands. Create or assign categories in individual player settings and rename, reorder or delete them under Manage categories. Categories use stable IDs. Deleting a category only removes that assignment. The Keep visible when inactive setting keeps inactive cards visible; the thumbtack enlarges up to two players until released/replaced; a third replaces the oldest. Focused Alexa text commands appear at desktop widths only; open a full player to access them on mobile.

Settings shows an always-available Save footer. Unsaved settings are retained locally during a frontend remount and saved only after confirmation. Native navigation outside the panel may remove the component before it can show a guard; the draft is retained for your return. Browser-local recovery is not a server-side backup. Clear browser website data to reset local interface state.

Manual mixer refresh invokes Home Assistant's supported update_entity service, using fair batches of up to 40 (12 for background refresh) and two concurrent requests. It waits briefly for delayed reports. Last-known values are excluded from master calculations. Some cloud and push-based integrations cannot force immediate upstream readings; a service submission alone is not a fresh device volume confirmation. Crescendo reports new volume-bearing state reports separately from unconfirmed devices and continues listening for live updates.

The Genius lyrics integration remains optional. Upstream Genius Lyrics exposes title, artist, lyrics and artwork but no authoritative song-page URL or ID. Crescendo does not invent links or use unsupported scraping.

## Upgrade protection

Schema 6 creates a private v5 settings backup. Existing preset membership migrates into Crescendo Groups; prior volume/mute preset values and logical entertainment systems are retained inactive for recovery. Existing category identities, enrollment, order, pins, appearance and journal are retained; obsolete category references are reconciled. Navigation hosting defaults off. Back up Home Assistant before updating; for rollback restore the pre-upgrade settings backup and prior integration version while preserving the journal.

### Desktop layout exception

Crescendo uses available desktop width for additional components, rather than stretching individual cards. Compact cards are capped at approximately 350/350/292/216/180 CSS pixels for the five column choices; narrow containers reduce the displayed column count. Focused cards are independently sized (about 350–480 px on desktop), stack as necessary, and never depend on the selected column count. The artwork-led 5/6-column layouts omit the volume slider; open a player or Mixer to adjust volume. Density and compact layout continue to control spacing and artwork shape; mobile uses the existing horizontal layout.

Alexa Media Player 5.26.0 exposes no dedicated read-volume service. Its public update_entity path invokes async_update, which can use cached player information or request remote state; its uncached path currently passes an unsupported keyword to _api_get_state. Idle devices may omit volume. Crescendo does not modify Alexa Media Player, call private APIs, or issue a volume-setting command to obtain a reading. Unknown or last-known values remain honestly identified.
