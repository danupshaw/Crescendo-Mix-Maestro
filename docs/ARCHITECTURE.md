# Architecture

- HA config flow creates a single config entry. Setup registers a local panel and a versioned native WebSocket API.
- Registry IDs are preference keys; entity IDs are resolved at request time. Unregistered entities cannot be enrolled until durable identity is available. No private names or installation-specific defaults.
- The shared journal owner observes registered selected media players. It has a dedicated database independent of Recorder and browser/dashboard state. See history ADR.
- All commands are submitted through supported HA actions with user context after allow-list/capability validation. The admin-only API rejects unconfigured or unavailable targets. Native action submission is not hardware confirmation.
- Frontend ES modules separate app navigation, media rendering, style tokens and icon data. Same mixer renderer is used in dialog and view. Settings persisted in server-side Store; theme override independent of browser.
- Optional Genius provider uses registry-backed explicit sensor mapping and its supported search action; Crescendo does not fetch lyrics independently. Optional Echo commands are sent via existing Alexa Media Player custom media type; no independent auth.
- Native sidebar is independent of Lovelace. The retired installer is removed; the legacy custom view registration remains only for old dashboard compatibility. No automatic dashboard writes or deletions.
- Only locally bundled app assets/font/icons. Media artwork uses reported HA proxy or HTTPS refs; no backend requests to user-provided URLs. Canvas palette extraction may be limited by browser CORS.
- Authoritative version is manifest, returned by backend, used for panel resource cache version and UI display.
- Central standards reviewed: version 1.6.0, commit ac0b15d1a8a7c7b00df5b00d4ad7415c7c13938f. Project-specific Lucide vocabulary overrides shared MDI default for app-owned controls; native sidebar still uses MDI. No private standards content redistributed.

## 0.4 design decisions

Standards reviewed at danupshaw/Upshaw-HA-Design-and-Development-Standards revision ac0b15d1a8a7c7b00df5b00d4ad7415c7c13938f (1.6.0). Reused the Semper Sentinel category-manager and Floating Nav Bar named-library patterns (select existing, rename, reorder, remove with confirmation); category identity is normalized to stable UUIDs rather than mutable labels.

The dashboard launcher creates one external CrescendoApp host, using existing authenticated hass context supplied by Lovelace. It does not inspect Home Assistant private DOM or register/modify dashboards. Resource registration is explicit and duplicate-safe by user instruction. Shared command keys use actual registry target and command family; confirmed snapshots, not service acknowledgements, clear spinners. Timeout and rejection restore the confirmed icon. Commands with no observable transition retain submission semantics. Scroll listeners persist independently of render; history restoration waits for its rows and uses a stable record anchor; transient UI state is kept in session storage with origin-local recovery and user/context separation. No authentication values or Echo input text are stored. Native HA navigation away from the panel cannot always be intercepted, so drafts survive without silently saving. Physical-device backgrounding remains a manual test.

Read-only inspection of 30 live Genius lyrics sensors confirmed the exposed attribute names include media_artist, media_title, media_lyrics, media_image, media_pyong_count and media_stats_hot, but not a song URL, ID or permalink. No sensor values or household identifiers are included.
