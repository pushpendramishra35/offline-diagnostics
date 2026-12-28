import { codes, states } from './types';
import type {
  DiagnosticCode,
  DiagnosticEvent,
  DiagnosticInput,
  DiagnosticSnapshot,
  Diagnostics,
  DiagnosticsOptions,
  OperationState,
} from './types';

function limit(value: number, name: string): number {
  if (!Number.isInteger(value) || value < 1 || value > 10_000) {
    throw new RangeError(`${name} must be an integer between 1 and 10000`);
  }
  return value;
}

export function createDiagnostics(options: DiagnosticsOptions = {}): Diagnostics {
  const maxEvents = limit(options.maxEvents ?? 200, 'maxEvents');
  const maxOperations = limit(options.maxOperations ?? 500, 'maxOperations');
  const now = options.now ?? Date.now;
  const events: DiagnosticEvent[] = [];
  const operations = new Map<string, DiagnosticEvent>();
  const listeners = new Set<() => void>();
  let droppedEvents = 0;
  let evictedOperations = 0;
  let cached: DiagnosticSnapshot | undefined;

  const publish = () => {
    cached = undefined;
    for (const listener of listeners) {
      // Observability must not interrupt an application's write path.
      try {
        listener();
      } catch {
        /* A subscriber owns its own errors. */
      }
    }
  };

  const getSnapshot = (): DiagnosticSnapshot => {
    if (cached) return cached;
    const counts: Record<OperationState, number> = {
      queued: 0,
      sending: 0,
      failed: 0,
      conflict: 0,
      blocked: 0,
      succeeded: 0,
    };
    for (const operation of operations.values()) counts[operation.state]++;
    cached = Object.freeze({
      counts: Object.freeze(counts),
      events: Object.freeze([...events]),
      operations: Object.freeze([...operations.values()]),
      droppedEvents,
      evictedOperations,
    });
    return cached;
  };

  return {
    record(input: DiagnosticInput) {
      if (
        typeof input.operationId !== 'string' ||
        !input.operationId.trim() ||
        input.operationId.length > 256
      ) {
        throw new TypeError('operationId must be a non-empty string of at most 256 characters');
      }
      if (!states.includes(input.state)) throw new TypeError('Unknown operation state');
      const attempt = input.attempt ?? operations.get(input.operationId)?.attempt ?? 0;
      if (!Number.isSafeInteger(attempt) || attempt < 0)
        throw new RangeError('attempt must be a non-negative safe integer');
      const at = now();
      if (!Number.isFinite(at) || at < 0)
        throw new RangeError('Clock must return a non-negative finite timestamp');
      const code =
        input.code === undefined
          ? null
          : codes.includes(input.code as DiagnosticCode)
            ? (input.code as DiagnosticCode)
            : 'unknown';
      const event = Object.freeze({
        operationId: input.operationId,
        state: input.state,
        attempt,
        code,
        at,
      });
      events.push(event);
      if (events.length > maxEvents) {
        events.shift();
        droppedEvents++;
      }
      operations.delete(input.operationId);
      operations.set(input.operationId, event);
      if (operations.size > maxOperations) {
        const oldest = operations.keys().next().value;
        if (oldest !== undefined) operations.delete(oldest);
        evictedOperations++;
      }
      publish();
    },
    getSnapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    inspect(stallAfterMs = 60_000) {
      if (!Number.isFinite(stallAfterMs) || stallAfterMs < 0)
        throw new RangeError('Invalid stall interval');
      const pending = [...operations.values()].filter((op) => op.state !== 'succeeded');
      const oldestPendingMs = pending.length
        ? Math.max(0, now() - Math.min(...pending.map((op) => op.at)))
        : 0;
      return Object.freeze({
        pending: pending.length,
        oldestPendingMs,
        stalled: pending.length > 0 && oldestPendingMs >= stallAfterMs,
      });
    },
    exportReport() {
      const aliases = new Map<string, string>();
      const sanitize = (event: DiagnosticEvent) => {
        let operation = aliases.get(event.operationId);
        if (!operation) {
          operation = `operation-${aliases.size + 1}`;
          aliases.set(event.operationId, operation);
        }
        return {
          operation,
          state: event.state,
          attempt: event.attempt,
          code: event.code,
          at: event.at,
        };
      };
      const snapshot = getSnapshot();
      return JSON.stringify(
        {
          schemaVersion: 1,
          counts: snapshot.counts,
          droppedEvents,
          evictedOperations,
          events: snapshot.events.map(sanitize),
          operations: snapshot.operations.map(sanitize),
        },
        null,
        2,
      );
    },
    clear() {
      events.length = 0;
      operations.clear();
      droppedEvents = 0;
      evictedOperations = 0;
      publish();
    },
  };
}
