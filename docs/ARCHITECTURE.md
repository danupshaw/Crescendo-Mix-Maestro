# Architecture

- HA config flow creates a single config entry. Setup registers a local panel and a versioned native WebSocket API.
- Registry IDs are preference keys; entity IDs are resolved at request time. Unregistered entities cannot be enrolled until durable identity is available. No private names or installation-specific defaults.
- The shared journal owner observes registered selected media players. It has a dedicated database independent of Recorder and browser/dashboard state. See history ADR.
- All commands are submitted through supported HA actions with user context after allow-list/capability validation. The admin-only API rejects unconfigured or unavailable targets. Native action submission is not hardware confirmation.
- Frontend ES modules separate app navigation, media rendering, style tokens and icon data. Same mixer renderer is used in dialog and view. Settings persisted in server-side Store; theme override independent of browser.
- Optional Genius provider uses registry-backed explicit sensor mapping and its supported search action; Crescendo does not fetch lyrics independently. Optional Echo commands are sent via existing Alexa Media Player custom media type; no independent auth.
- Native Lovelace management calls documented WebSocket dashboard/resource APIs. Default path contains a hyphen. Existing owned dashboard configs are backed up, conflict checked, and verified after writes; unrelated dashboards and user cards are not overwritten. Dashboard restore checks scope. Automatic installation is attempted on first sidebar open only when the path is unused; manual installation checks existing ownership, backs up changes, and supports recovery. Live dashboard API round-trip and rollback still require owner verification.
- Only locally bundled app assets/font/icons. Media artwork uses reported HA proxy or HTTPS refs; no backend requests to user-provided URLs. Canvas palette extraction may be limited by browser CORS.
- Authoritative version is manifest, returned by backend, used for panel resource cache version and UI display.
- Central standards reviewed: version 1.6.0, commit ac0b15d1a8a7c7b00df5b00d4ad7415c7c13938f. Project-specific Lucide vocabulary overrides shared MDI default for app-owned controls; native sidebar still uses MDI. No private standards content redistributed.
