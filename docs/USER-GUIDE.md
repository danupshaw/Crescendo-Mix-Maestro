# Configuration, operations and troubleshooting

Initial owner-testing release. Make a Home Assistant backup before installation.

1. Follow the README custom repository workflow.
2. Use Settings → Players to select media players. Set logical systems only after selecting all participating devices. Use explicit per-player maximum volume and fixed-output flags where needed.
3. The top player search includes configured idle players. Click a player card to expand. Select Focus player to pin a larger presentation; use Remove focus to return. Only expanded or focused presentations have seeking controls. Unsupported actions are hidden.
4. The Mixer can be opened from Players or its own view. Individual vertical faders target existing players. Master volume uses the configured adjustment mode and caps each player at its limit. Mute-all requires explicit confirmation. Device reports remain authoritative.
5. Native groups use integration capabilities. Inferred groups are visual only; control individual members if transport is not shared. Presets are explicit commands, not background sync. To start an existing Music Assistant favorite with a preset, select a compatible member and Choose favorite.
6. History includes media sessions when configured collection is enabled, even when no frontend is open. Use date, media and player filters; export CSV or delete completed records. Clearing history is irreversible. A Home Assistant backup is recommended before destructive operations.
7. Genius lyrics need the optional Genius Lyrics integration and the appropriate associated sensor selected in Settings → Players. Select Lyrics on an expanded player. No synchronized timing is invented. Echo commands appear only on detected compatible Alexa Media Player hardware; acknowledgement indicates submission, not execution.
8. The first native sidebar opening attempts to create a dedicated dashboard if its path is free. Save settings before manual installation or updating. Back up the configuration first; use the existing dashboard backup to restore if needed. Do not attempt to overwrite unrelated dashboard paths.

## Problems to check

- A player is missing: confirm it exists and is enabled in HA's entity registry, then search Settings and select it. Unavailable players are labeled and cannot receive commands.
- Volume doesn't match: confirm the upstream player reports volume changes in Home Assistant, check fixed/maximum settings, and wait for state feedback.
- Lyrics unavailable: confirm the optional integration, sensor mapping, current artist/title, and Genius provider result. Plain lyrics only.
- Artwork lacks extracted colors: upstream CORS/privacy controls or missing artwork can cause Foxy FM fallback.
- Queue not present: no supported universal queue API exists; view and edit only where the upstream integration exposes supported queue capabilities.
- Dashboard conflict: choose a new hyphenated path; Crescendo does not replace an unrelated dashboard.
- App installation/update: confirm the version and files in Marketplace then restart. A missing integration may require frontend refresh. No private repository token is needed for the public URL.
