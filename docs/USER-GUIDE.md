# Crescendo user guide

Install/update via the existing public custom repository in Marketplace/HACS, restart HA, then open Crescendo from the sidebar. No additional dashboard is required.

- **Players:** Select players in Settings, confirm, arrange and save. Two independent checkboxes govern appearance on the main page and mixer. Removing enrollment retains settings and history. Use Keep visible when inactive in player settings to pin independently of focus; the compact and expanded thumbtacks toggle focus. The popup supports transport, artwork expansion/minimization, lyrics with return, queue, source, Echo commands and groups as capabilities allow.
- **Appearance:** choose Classic Foxy FM, Artwork gradient, Full artwork or Blurred artwork globally or per player. Preview the selected mode.
- **Mixer:** scroll horizontally for more channels. Click names to open controls. Missing supported volumes are unknown, not zero; refresh in the background or manually. Group adjustment modes act only on known adjustable volumes. Device service acceptance does not confirm physical playback.
- **History:** newest first with date groups, cached artwork when available, filters, CSV, individual action menus and clear under History and privacy. Shared history cannot be destructively shortened without agreement.
- **Genius:** get the optional integration at https://github.com/robert-alfaro/genius-lyrics, install and configure to monitor the player. If association is ambiguous or unavailable, use the conditional sensor selector in the lyrics interface. Crescendo never guesses based on similar names.

## Upgrade / rollback

0.1.0 settings are migrated on load; legacy enrolled players keep their registry identities, order, pins, names and settings, and default to both views. Old card background maps to the corresponding coordinated mode, legacy artwork color flags without a background map to Artwork gradient. The old dashboard path is removed from active preferences; no existing dashboard or Lovelace resource is deleted. A private HA storage backup (`.storage/crescendo.settings.v1-backup`) is created before writing upgraded settings. Back up HA before updating. If rollback is necessary, stop HA, preserve the current settings and history database, restore the pre-upgrade HA backup or copy the v1 backup's data into the prior settings storage file using a trusted administrator, install 0.1.0, and restart. The journal schema remains compatible; 0.2 adds separate thumbnail tables. Never delete the journal when uninstalling Crescendo.

Old dashboard links can be replaced with /crescendo/players, /crescendo/mixer, /crescendo/history or /crescendo/settings. Review any obsolete dashboard, preserving user-added content before manually removing it.

## 0.3.0 interface

Use Active to display playing, buffering, eligible paused and pinned players; All players also shows inactive enrolled players enabled on the main page. In 0.3.0, compact pins controlled visibility and the expanded thumbtack controlled focus independently; the 0.4.1 controls are described below. Lyrics and artwork close to the previous player controls. Mixer master volume commits only after releasing the slider, with the original gesture volumes as its baseline. The Settings preview is isolated from devices. Genius fallback selection appears only when association cannot be established.

## Version 0.4

Click the Active/All pill to cycle; select categories, areas, or groups in the dropdowns. Viewing a group does not activate it. Use Settings → Manage categories for the persistent library. In 0.4.0, the separate focus icon selected one enlarged player; the 0.4.1 controls below supersede that behavior. Save settings using the viewport footer, or choose Save, Discard or Stay on an internal view change with unsaved edits.

Settings → Dashboard integration provides copyable launcher YAML. Register the module as a JavaScript resource once, then use the custom launcher card. See README for setup and external frontend invocation. The mixer uses the group adjustment mode from Settings → Volume.

## Desktop and focus

Choose 2–6 desktop compact columns in Player presentation; the higher densities use artwork-led cards with sliders (0.5.1). The thumbtack toggles shared focus and the expand icon only opens controls. Two focused players are allowed; focusing a third replaces the oldest. Keep visible when inactive is a separate player preference. Desktop mixer channels wrap at 130 px and master width is capped at 682 px; all mobile channels wrap onto centered rows (0.5.1).

## 0.5.0

See [Crescendo Groups, mixer refresh and Navigation Bar Card Integration](V0.5-GUIDE.md). Group presets and Logical Entertainment Systems are inactive; group membership is preserved. Use the stacked layers to reach individual controls. In the mixer, group/category/area selection limits the master to the displayed eligible channels. For an unknown individual volume use its refresh icon, or the mixer-wide refresh. A report from Home Assistant is not necessarily a fresh hardware reading.


## 0.5.1

Mixer rows wrap vertically in every presentation. Explicit refresh may mute/unmute an eligible Alexa device whose volume is unknown; the provider may restore 50%. Already-muted devices are excluded. No volume recovery commands run automatically. An unconfirmed unmute is explicitly reported; check the device. The Lyrics and History metadata links use the local Genius slug rules documented in the README; links are best-effort, not proof of the corresponding recording. On physical iOS devices, verify field editing, gesture ownership and popup scroll restoration.
