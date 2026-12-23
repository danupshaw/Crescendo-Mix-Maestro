## 0.5.1

- Centered wrapping mixer channels, dynamic Mix titles and centered fader/refresh alignment.
- Explicit eligible Alexa mute/unmute volume recovery; read-only automatic refresh, possible upstream 50% fallback.
- 33% larger compact card caps, stable volume and metadata regions, full-density sliders, consistent focus/expand and artwork interactions.
- Genius song/artist/album metadata links, shared keyboard-aware viewport, scroll isolation, circular pending indicators and visible command feedback.
- No storage schema changes. Persistent backend volume memory engine deferred.

## 0.5.0

- Crescendo Groups, conservative consolidation, coordinated commands and individual member controls.
- Filter-scoped mixer, permanent individual refresh, independent automatic/manual cooldowns and persisted confirmed volume cache.
- Optional reusable navigation card host with validated reference YAML, independent clearance and preview.
- Settings category integrity, draft navigation confirmation, selection stability, responsive toolbar, direct artwork and focused-player controls.
- Schema 6 migration retains historical data, inactive logical systems and preset configurations.

## 0.4.1

- Bounded desktop mixer channels and master fader; configurable 2–6 compact columns.
- Two independent focused players, correct expand and focus semantics, and separate inactive visibility preference.
- Fair refresh scheduling, delayed report confirmation, last-known volume, LAN-safe Settings creation and semantic dirty-state tracking.
- Shared wheel scrolling across panels and dialogs.

## 0.4.0

- Dashboard-embeddable Mixer and Active Players launchers, shared player and popup infrastructure.
- Exclusive focused player, cycling visibility filter, centralized categories and group filtering.
- Durable route, scroll, draft and contextual state; Settings Save footer and leave confirmation.
- Shared pending-state indicators, manual refresh reporting, metadata normalization, appearance and density repairs.
- Schema 4 preserves existing configuration and journal; optional Genius URL enhancement omitted because no authoritative URL is exposed.

## 0.3.0

- Refine navigation, session continuity, player layouts, mixer gesture handling, and settings appearance previews.
- Preserve existing configuration and playback history through a versioned settings migration.

# Changelog

## 0.2.0 — interface and reliability

**Update:** Back up Home Assistant, update Crescendo through its existing custom repository, restart, and open Crescendo in the sidebar. A previously installed Crescendo Lovelace dashboard is no longer needed; it is not deleted automatically.

- Selected-player enrollment, independent main-page/mixer participation, accessible arrangement, coordinated appearance modes, immediate pinning and independent focus.
- Compact transport and Echo controls, in-popup artwork and lyrics modes, automatic Genius association where the installed provider exposes its monitored player.
- Console faders, five-channel target on portrait mobile screens, known/unknown/fixed/unsupported volume states, selective rate-limited refresh.
- Recent artwork-led history, collapsible filters, compact action menus and bounded local artwork thumbnails for newly observed playback.
- Non-destructive migration of 0.1.0 preferences, with a private rollback backup; history remains in the existing shared journal.

Live hardware, Companion App, and Marketplace update behavior require owner acceptance. No default catalog submission.

## 0.1.0 — initial owner-testing release

**First installation:** add the public repository to HACS/Marketplace as an Integration, download 0.1.0, restart Home Assistant, and add Crescendo in Devices & services.

- Registry-backed media player selection, playback controls, logical systems, groups and whole-home volume mixer.
- Music Assistant queue selection, removal and reordering when the installed provider exposes the required capabilities; group presets can start a saved Music Assistant favorite.
- Private SQLite playback history with filtering, CSV export, retention and shared collector lifecycle. Foxy FM is unchanged.
- Dedicated native sidebar plus automatic creation of a dedicated Lovelace dashboard on first open, if its path is unused and Lovelace storage resources are supported. Manual installation/recovery remains available.
- Original approved light/dark fox artwork and local appearance settings.

**Validation status:** intended for hands-on owner testing, not a claim of production or physical-device certification. Queue, favorite, Echo, Genius, native groups, Home Assistant Companion App, Floating Nav Bar and live Marketplace install/update behavior must still be confirmed on the target installation. No default catalog submission.
