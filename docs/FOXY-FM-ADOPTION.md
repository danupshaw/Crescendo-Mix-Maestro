# Future Foxy FM adoption

This is a plan only. The existing Foxy FM integration and history are unchanged.

1. Extract the shared engine, owner and typed contract into an independently versioned backend shared integration/package chosen after verifying HA distribution and lifecycle behavior. Both consumers discover a single owner; no required installation of the other application.
2. Add Foxy FM's music-only query filter and selection resolver. Define retention ownership and explicit admin consent for enabling/disabling collection, deleting records or pruning shared history.
3. Take immutable backups of legacy history, the new SQLite store and configuration. Inspect representative data and validate legacy timestamps, track/artist, source and identity mapping. Distinguish verified player mapping from ambiguous references.
4. Dry-run import using the idempotent importer and compare record counts, timestamps, unknown durations and duplicates. Improve cross-format deduplication with explicit confidence; do not silently invent historical durations or erase ambiguous records.
5. Validate installation with either application alone, both together in either order, concurrent queries, restart, upgrades, removal and controlled retention. Only one shared observer/collector should own new data. Compare against fixture and real playback events and verify Foxy FM UI history and Crescendo all-media history.
6. On approved migration, atomically switch collection ownership, keep legacy files intact/read-only, and record the cutover boundary. Rollback re-enables the old collector and restores the prior verified settings/database snapshot if required; preserve newly collected data for reconciliation. Never delete the legacy data without explicit authorization.
7. Investigate shared palette, artwork, capability and lyrics adapters separately. Do not ship Foxy FM changes in Crescendo 0.1.0.
