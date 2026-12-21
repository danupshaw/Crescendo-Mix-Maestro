# Release verification and owner acceptance

Target: 0.1.0, first numbered owner-testing release. The owner authorized continuation through publication after discussing the distinction between automated tests and live hardware acceptance. This is not a production certification.

## Evidence and safeguards

- Shared standards 1.6.0 at `ac0b15d1a8a7c7b00df5b00d4ad7415c7c13938f` retrieved at current main; same revision as foundation.
- Approved originals verified byte-for-byte against repository artwork hashes; no private household identifiers or secrets are included.
- Foundation GitHub Actions run 50856404299 successfully ran the original unit, package, JS syntax, and synthetic Chromium checks. Downloaded original synthetic UI screenshots reviewed; not real hardware.
- Release workflow executes unit tests, syntax/package validation, isolated real Core smoke test, and desktop/tablet/mobile synthetic browser checks before publication. The run and its artifacts are the authoritative current test evidence.
- History is retained on unload, shared ownership is protected across restart, and cross-consumer destructive pruning is suspended until shared retention policy is approved. No Foxy FM modification.
- Dedicated Lovelace creation occurs automatically on the first native sidebar open; existing paths are not touched automatically. Manual installation backs up owned dashboards and checks conflicts. Unsupported YAML resources leave the native sidebar available.
- Music Assistant actions use existing installed service and SDK capability; no separate authentication or custom transport. Favorite references must still be present in the provider's favorite library to play. Unsupported actions are hidden or fail safely.

## Remaining live validation

Actual target HA Marketplace installation/update and UI version, real physical group/volume/queue commands, Genius retrieval and Echo execution, actual Companion App/layout and Floating Nav Bar interaction remain pending. Test with selected noncritical players first and use a HA backup. There is no prior distributed version; populated reload/identity continuity is exercised in the isolated Core fixture rather than claiming a Marketplace upgrade.

Native provider capabilities and supported APIs vary. Dedicated independent distribution of the reusable history package and integrating Foxy FM are a future separately authorized project; the engine and HA owner are now separate, reusable modules. The current API does not require Foxy FM to be installed and preserves records between consumer unloads. No general default-catalog submission.
