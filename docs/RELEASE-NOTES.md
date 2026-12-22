## Crescendo 0.4.0 — Dashboard integration and interface continuity

- Dashboard launcher cards open the same Mixer and Active Players interfaces without leaving a dashboard. Register the supplied module as a Lovelace resource once. No dashboard is edited automatically.
- Compact cycling visibility filter, category/area and speaker-group filters; persistent multi-category library with stable identities and versioned migration.
- Exclusive embedded focus, shared expanded player appearance, consolidated transport controls, and pending-state spinners for observable commands.
- Immediate layout, density and appearance previews; richer artwork gradients, restrained blur, isolated sample player.
- Viewport-owned Settings Save footer, guarded internal/native view changes, draft recovery, browser-local scroll and nested-popup state.
- Mixer uses the saved adjustment mode; manual refresh requests Home Assistant update_entity and distinguishes new reports from unconfirmed refreshes.
- History action pill, album/provider normalization, retained playback journal.

Update through the existing HACS custom repository, back up, restart Home Assistant, and reload frontend resources. Genius song links remain unavailable: the upstream integration retrieves a song internally but does not expose the song ID or page URL in supported attributes. Guessing slugs is not reliable. Device-specific refresh may return no new report, especially for push/cloud integrations. Physical iOS suspension and HACS rollout are separate manual acceptance checks.
