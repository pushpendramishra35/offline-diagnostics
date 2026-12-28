# Observer boundary

![Browser workbench](screenshots/workbench.jpg)

The store accepts an opaque operation ID, a known state, an optional attempt count and an optional code. It copies explicit fields into frozen observations. A bounded array holds recent events; a bounded least-recently-observed map holds each retained operation's latest state.

Snapshots are frozen and cached until a change. React's separate adapter consumes `subscribe` and `getSnapshot` through `useSyncExternalStore`. Subscriber exceptions are isolated from application writes and other subscribers. The core imports no platform or React runtime.

Exports construct a new allowlisted object. Original IDs become aliases within each report. Code strings outside the finite known set become `unknown`; extra fields are never copied. This avoids trying to detect every kind of secret in arbitrary nested data.

The observer accepts any starting state so applications can reconstruct pending operations after persistence recovery. It neither enforces a transition graph nor confirms requests. Only the application knows when an operation has met its confirmation boundary. In FieldOps, a server receipt plus successful local persistence establishes that boundary.

Retention can evict active entries; counts are about retained observations only. This is deliberately a diagnostic view, not queue persistence or an audit ledger. Stall age is measured since a retained operation's latest observed transition. The caller must trigger inspection; no timer or background worker runs here.

The standalone browser workbench installs a freshly packed artifact into generated `.demo/`. ESM, CommonJS and declarations are checked from that consumer. No example import is aliased to the source tree.
