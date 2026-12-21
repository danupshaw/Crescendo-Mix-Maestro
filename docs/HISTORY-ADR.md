# ADR — shareable local media history

Status: implemented for owner testing, live acceptance pending. API 1, schema 1.

## Alternatives examined

| Alternative | Advantages | Drawbacks |
|---|---|---|
| Home Assistant Recorder queries | Existing HA database, no separate collector | Retention may remove history; raw state changes require costly reconstruction; shared session deduplication and privacy controls are awkward |
| Foxy FM JSON-like bounded history | Simple, proven coalescing and local storage, existing legacy records | Current 500-entry bound, near-time duplicate suppression, no durable session duration/participant model; UI/runtime tightly coupled |
| Independent append-only JSON journal | Easy inspection and append | Crash-safe retention, indexed filtering, migrations and multi-consumer concurrency require custom mechanisms |
| SQLite normalized session/participant tables and versioned collector | Transactional updates, indexed filtering, backup API, retention, portable independent collector | Requires explicit schema/lifecycle; durable local disk and executor serialization; event evidence remains imperfect |

Selected SQLite without external requirements. Do not copy Foxy FM's collector or private data. Reuse successful ideas—registry identity, coalesced observation and conservative matching—without the bounded history architecture.

## Contract

The underlying pure Python engine has a documented API: observe, checkpoint, disconnect, query, export_csv, prune, delete, clear, import_legacy, backup, close. Sessions contain start/end, media metadata, union-of-playing duration, and participants. Observations maintain active identity/snapshot; restart closes outstanding sessions at durable checkpoint rather than assuming elapsed downtime. Pauses do not increase duration; seeks normally keep the same session; near-end repeat-one reset constitutes a new session. If metadata is too weak to distinguish a repeat, do not fabricate a separate session.

The HA owner in runtime is registered under `hass.data["upshaw_media_history_v1"]` and exposes register(client,resolver,version), detach(client), and engine. It has one event listener and serialized asynchronous queue. Consumer resolvers expose explicitly selected player snapshots and must use stable registry IDs. A checkpoint every 30 seconds durably records observed playing time without polling devices. One SQLite database lives in HA's private .storage directory. Transactions, foreign keys, WAL and schema version prevent partial records and allow consistent backup. The database is intentionally retained when integration unloads or is removed. Do not directly open a second writer; future consumers discover the existing owner. The HA owner and atomic acquire/release factory are in journal_owner.py; consumers may reuse the same versioned module and runtime key. The journal persists consumer identities and suspends global destructive retention after a second consumer participates. Future standalone packaging and Foxy FM migration remain separately authorized.

Native reported membership can establish a shared session. Inference requires same media ID, source and compatible duration/position. Distinct media or divergent positions remain independent; matching titles alone are insufficient. This is an observation, not a device sync operation. There is no perfect way to distinguish two independently started copies of an identical track at the same instant. A newly observed native join consolidates subsequent playback without retroactively erasing independent listening. Restart finalizes prior sessions at the last checkpoint without counting downtime. Native group transitions and high-volume event backlog behavior still need live validation.

## Privacy

History is local, not shared externally. Store only necessary metadata; strip query strings from artwork references; do not persist lyrics. CSV neutralizes spreadsheet formula prefixes. Admin access only. Backups and exports may contain private metadata; keep them private. The legacy importer is idempotent and does not modify source rows, and imported historical listening duration remains unknown (zero, not an invented estimate). Retain source backups. Schema 1 refuses newer database versions; future migrations must be explicit and transactional.

## Release gates

Pure unit tests demonstrate core session accounting and consumer query concurrency, but this does not establish correct native Home Assistant setup, API interoperability, all group lifecycle transitions, database migrations or physical playback tracking. See RELEASE-READINESS.md.
