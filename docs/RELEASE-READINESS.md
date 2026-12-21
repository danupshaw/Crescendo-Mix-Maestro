# 0.3.0 release readiness

Development candidate. Release requires passing Chromium and WebKit rendered regression, populated 0.2.0 upgrade/rollback smoke tests, and review of screenshot artifacts. Physical iOS and Lenovo M9 and actual playback-device testing are not covered by browser emulation. HACS discovery must be verified separately after publication.

Root causes: compatibility card navigation omitted the Lovelace route update; native panel replaced history without notifying HA; component-local focus and popup state were lost on destruction; scroll restoration preceded expansion restoration; intermediate master input events were debounced as commands against changing device volumes. Changes use HA location events and browser-scoped navigation state, restore expanded sections first and separate gesture previews from submitted adjustments.

Existing history storage and artwork cache are unchanged. No live services were called for development tests. Optional Genius history URL is omitted pending authoritative provider metadata.
