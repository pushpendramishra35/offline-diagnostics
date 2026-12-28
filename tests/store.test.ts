import { describe, expect, it } from 'vitest';
import { createDiagnostics } from '../src/index';

describe('diagnostic observer', () => {
  it('keeps failed work visible until explicitly retried and confirmed', () => {
    const d = createDiagnostics({ now: () => 100 });
    d.record({ operationId: 'op-1', state: 'queued' });
    d.record({ operationId: 'op-1', state: 'sending', attempt: 1 });
    d.record({ operationId: 'op-1', state: 'failed', code: 'network' });
    expect(d.getSnapshot().counts.failed).toBe(1);
    expect(d.getSnapshot().counts.succeeded).toBe(0);
    d.record({ operationId: 'op-1', state: 'sending', attempt: 2 });
    d.record({ operationId: 'op-1', state: 'succeeded' });
    expect(d.getSnapshot().counts.succeeded).toBe(1);
    expect(d.getSnapshot().counts.failed).toBe(0);
  });

  it('never exports payloads, arbitrary identifiers or arbitrary errors', () => {
    const d = createDiagnostics();
    const unsafe = {
      operationId: 'person@example.com',
      state: 'failed' as const,
      code: 'Bearer secret-token',
      notes: 'medical note',
      payload: { token: 'secret' },
    };
    d.record(unsafe);
    const report = d.exportReport();
    for (const secret of [
      'person@example.com',
      'secret',
      'medical',
      'Bearer',
      'payload',
      'notes',
    ]) {
      expect(report).not.toContain(secret);
    }
    expect(JSON.parse(report).events[0]).toMatchObject({
      operation: 'operation-1',
      code: 'unknown',
    });
  });

  it('bounds history and tracked operations without losing the latest counts', () => {
    const d = createDiagnostics({ maxEvents: 3, maxOperations: 2 });
    for (let i = 0; i < 10; i++) d.record({ operationId: String(i), state: 'queued' });
    expect(d.getSnapshot().events).toHaveLength(3);
    expect(d.getSnapshot().operations).toHaveLength(2);
    expect(d.getSnapshot().droppedEvents).toBe(7);
    expect(d.getSnapshot().evictedOperations).toBe(8);
    expect(d.getSnapshot().counts.queued).toBe(2);
  });

  it('caches immutable snapshots and isolates subscriber failures', () => {
    const d = createDiagnostics();
    const before = d.getSnapshot();
    expect(d.getSnapshot()).toBe(before);
    let notifications = 0;
    d.subscribe(() => {
      throw new Error('consumer failure');
    });
    const off = d.subscribe(() => {
      notifications++;
    });
    expect(() => d.record({ operationId: '1', state: 'queued' })).not.toThrow();
    expect(notifications).toBe(1);
    const after = d.getSnapshot();
    expect(after).not.toBe(before);
    expect(() => {
      (after.counts as { queued: number }).queued = 99;
    }).toThrow();
    off();
    d.record({ operationId: '1', state: 'sending' });
    expect(notifications).toBe(1);
  });

  it('validates runtime events without changing existing state', () => {
    const d = createDiagnostics();
    expect(() => d.record({ operationId: '', state: 'queued' })).toThrow();
    expect(() => d.record({ operationId: '1', state: 'bogus' as 'queued' })).toThrow();
    expect(() => d.record({ operationId: '1', state: 'queued', attempt: -1 })).toThrow();
    expect(d.getSnapshot().events).toHaveLength(0);
    expect(() => createDiagnostics({ maxEvents: 0 })).toThrow();
  });

  it('clears retained data and reports whether a queue is stalled', () => {
    let time = 0;
    const d = createDiagnostics({ now: () => time });
    d.record({ operationId: '1', state: 'queued' });
    time = 61_000;
    expect(d.inspect(60_000).stalled).toBe(true);
    d.record({ operationId: '1', state: 'succeeded' });
    expect(d.inspect(60_000).stalled).toBe(false);
    d.clear();
    expect(d.getSnapshot().operations).toHaveLength(0);
    expect(JSON.parse(d.exportReport()).events).toEqual([]);
  });
});
