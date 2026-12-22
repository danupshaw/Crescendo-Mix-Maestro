# Crescendo 0.5.0

Whole home media player orchestration.

## Improvements
- Crescendo Groups: conservative matching-content consolidation, coordinated capability-aware controls, individual member popups and mixer filtering independent of playback.
- Manual volume refresh is independent of the automatic cooldown; individual mixer channels have permanent refresh controls. Confirmed and last-known volumes are distinguished. Master volume applies only to eligible displayed channels.
- Optional top and bottom Navigation Bar Card Integration, with independent clearance, safe validation and preview of installed Floating Nav Bar reference configurations.
- More durable interface state, nested popup and Settings draft persistence, improved keyboard and responsive layout handling and selection-list stability.
- Category reference reconciliation, reliable unsaved-changes workflow, improved focused player and artwork controls, and compact filter layout.
- Schema 6 migration preserves history, existing enrolled players and recoverable legacy group and logical-system preferences. Obsolete preset actions and logical systems are inactive.

## Updating
Back up Home Assistant, download 0.5.0 using the existing HACS custom repository, restart Home Assistant and reload Crescendo. No reinstallation or new repository is required. See the [README](https://github.com/danupshaw/Crescendo-Mix-Maestro/blob/main/README.md), [changelog](https://github.com/danupshaw/Crescendo-Mix-Maestro/blob/main/CHANGELOG.md) and [0.5 guide](https://github.com/danupshaw/Crescendo-Mix-Maestro/blob/main/docs/V0.5-GUIDE.md).

## Verification and limitations
Publication is gated on successful automated unit, Chromium and WebKit rendering, package-integrity, and isolated Home Assistant Core clean-install, populated-upgrade and rollback checks. Screenshots use synthetic fixtures, not physical devices. Actual iPhone backgrounding, keyboard and WebView behavior, installed navigation-card hosting, and HACS update discovery on an existing household installation remain hands-on acceptance checks. This release does not claim those tests have passed.

Idle Alexa Media Player devices may not report volume through Home Assistant's supported read-only update pathway. Crescendo does not issue volume-setting commands to discover volume, and cannot guarantee a fresh hardware reading. Navigation card embedding currently supports Floating Nav Bar reference YAML and requires its installed frontend resource; manual space reservation is independent. Arbitrary custom cards are not certified. Genius song-specific history links remain omitted because a verified authoritative song URL is not available from the supported provider interface.
