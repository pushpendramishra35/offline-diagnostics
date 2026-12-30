# Offline diagnostics

An observer for offline work. Keep a bounded timeline of queue transitions, inspect failed or stalled operations, and export a support report without the queued payload.

The queue remains yours. This package does not persist, schedule, retry, or transmit anything.

## Try it

```sh
npm ci
npm run demo
```

Open the local URL printed by Vite. The browser workbench simulates a failed inspection and a confirmed retry. It installs the freshly built tarball into a separate consumer, without React or a backend.

## Use it

Version 0.1.0 is source-distributed on GitHub; it has **not** been published to the npm registry. Build a tarball first:

```sh
npm ci
npm pack
# In another project:
npm install /path/to/pushpendra-offline-diagnostics-0.1.0.tgz
```

```ts
import { createDiagnostics } from '@pushpendra/offline-diagnostics';

const diagnostics = createDiagnostics({ maxEvents: 200, maxOperations: 500 });
diagnostics.record({ operationId: 'opaque-local-id', state: 'queued' });
diagnostics.record({ operationId: 'opaque-local-id', state: 'sending', attempt: 1 });
diagnostics.record({ operationId: 'opaque-local-id', state: 'failed', code: 'network' });

console.log(diagnostics.inspect());
const supportReport = diagnostics.exportReport();
```

Record `succeeded` only after your application's confirmation boundary. A request starting, a timeout, or an optimistic update is not confirmation.

### React and React Native

```tsx
import { useDiagnostics } from '@pushpendra/offline-diagnostics/react';

function QueueSummary() {
  const { counts } = useDiagnostics(diagnostics);
  return <span>{counts.failed} failed operations</span>;
}
```

Use your platform's text primitive in React Native. Keep the observer stable across renders. React is an optional peer; the core has no runtime dependencies. `getSnapshot()` is referentially stable until a change and returns frozen data.

## Contract

| Method                                            | Behavior                                                                                                             |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `record({ operationId, state, attempt?, code? })` | Records one observation. State can begin anywhere to support hydrated queues. It does not enforce queue transitions. |
| `getSnapshot()`                                   | Frozen timeline, latest retained operation states, counts and eviction totals. IDs are visible locally.              |
| `subscribe(listener)`                             | Synchronous notification; returns unsubscribe. A listener exception does not interrupt other subscribers.            |
| `inspect(stallAfterMs = 60000)`                   | Reports non-success operations with no recent observed transition. It neither polls nor diagnoses connectivity.      |
| `exportReport()`                                  | Allowlisted JSON with report-local aliases; no original IDs, payloads or free-text errors.                           |
| `clear()`                                         | Removes in-memory history and counters.                                                                              |

Codes: `network`, `timeout`, `rate_limit`, `server`, `validation`, `revision`, `storage`, `unknown`. Unrecognized strings become `unknown`. Counts cover **retained operations**, not the entire application's queue. Eviction is least-recently-observed; active entries can be evicted. Events and operations have independent limits (1–10000). A succeeded operation remains until eviction or clear.

## Privacy boundary

Only explicit fields are copied. Original IDs are stored in memory and exposed to local subscribers; pass opaque IDs. Export replaces those IDs, but states, timestamps, counts and retry patterns remain. Review reports before sharing. This is not a PII detector, anonymization guarantee or encrypted store. The package never accepts metadata bags or error messages in its report schema.

For persistence, hydrate your own queue and record its current states. Do not treat this lossy observer as your source of truth.

## Development

Node 22 or newer.

```sh
npm run check
npm run test:coverage
npm pack
```

ESM, CommonJS and declarations ship in the tarball. Tests cover retention, state summaries, runtime validation, frozen snapshots, subscriber isolation, stall detection, and payload-free reports. See [FieldOps Mobile](https://pushpendramishra35.github.io/aboutme/demos/fieldops/) for a persisted queue consumer.

## Design choices

- Observer instead of a queue engine: easy to integrate without replacing working persistence.
- Allowlisted reports instead of recursive redaction: unknown fields cannot leak by default.
- Plain events instead of framework adapters in core: Node, browser and React Native can share it.

MIT. Small API, explicit limits. Issues with a minimal reproduction are welcome.
