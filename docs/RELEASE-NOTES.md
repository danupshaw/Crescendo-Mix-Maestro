## Crescendo 0.4.1 — desktop layout, focus and reliability

Back up, update through the existing HACS custom repository, restart Home Assistant and reload the frontend. If you use a dashboard launcher, update its existing resource URL to `/crescendo_static/crescendo.js?v=0.4.1`.

- Fixed 130 px desktop mixer channels, natural wrapping and a left-aligned master fader approximately five channels wide; mobile horizontal scrolling is preserved.
- Settings → Player presentation → Desktop player columns: 2–6; 2/3 horizontal, 4 condensed horizontal, 5/6 artwork-led vertical. Compact layout and density still determine artwork shape, spacing and padding.
- Up to two focused players; the thumbtack controls focus, the expand icon opens controls only. A third focus replaces the oldest. Use the separate Keep visible when inactive checkbox in player settings.
- Responsive focused-player sizing independent of compact columns; desktop focus stays on the left.
- Corrected LAN HTTP creation, semantic unsaved-changes detection, sticky save, and shared wheel scrolling.
- Fair, bounded volume refresh with delayed state-report reconciliation and explicit last-known/unknown values.

Alexa Media Player 5.26.0 has no dedicated read-volume service and its uncached state refresh passes an unsupported keyword to the internal state function. Crescendo uses the public Home Assistant update_entity service and does not patch Alexa Media Player, fabricate readings or change actual volume as a refresh workaround. Real Echo/device and mobile Companion App acceptance remain separate from simulated tests.
