import { useSyncExternalStore } from 'react';
import type { Diagnostics, DiagnosticSnapshot } from './types';

/** Keep the observer instance stable (outside render or in useState). */
export function useDiagnostics(observer: Diagnostics): DiagnosticSnapshot {
  return useSyncExternalStore(observer.subscribe, observer.getSnapshot, observer.getSnapshot);
}
