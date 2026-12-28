export const states = ['queued', 'sending', 'failed', 'conflict', 'blocked', 'succeeded'] as const;
export type OperationState = (typeof states)[number];
export const codes = [
  'network',
  'timeout',
  'rate_limit',
  'server',
  'validation',
  'revision',
  'storage',
  'unknown',
] as const;
export type DiagnosticCode = (typeof codes)[number];

/** Pass opaque local IDs, never customer names, email addresses or URLs. */
export interface DiagnosticInput {
  readonly operationId: string;
  readonly state: OperationState;
  readonly attempt?: number;
  readonly code?: string;
}
export interface DiagnosticEvent {
  readonly operationId: string;
  readonly state: OperationState;
  readonly attempt: number;
  readonly code: DiagnosticCode | null;
  readonly at: number;
}
export interface DiagnosticSnapshot {
  readonly events: readonly DiagnosticEvent[];
  readonly operations: readonly DiagnosticEvent[];
  readonly counts: Readonly<Record<OperationState, number>>;
  readonly droppedEvents: number;
  readonly evictedOperations: number;
}
export interface DiagnosticsOptions {
  readonly maxEvents?: number;
  readonly maxOperations?: number;
  readonly now?: () => number;
}
export interface Diagnostics {
  record(input: DiagnosticInput): void;
  getSnapshot(): DiagnosticSnapshot;
  subscribe(listener: () => void): () => void;
  inspect(stallAfterMs?: number): {
    readonly stalled: boolean;
    readonly oldestPendingMs: number;
    readonly pending: number;
  };
  exportReport(): string;
  clear(): void;
}
