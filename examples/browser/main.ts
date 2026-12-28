import { createDiagnostics } from '@pushpendra/offline-diagnostics';
import './style.css';

const observer = createDiagnostics();
const get = (id: string) => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing demo element: ${id}`);
  return element;
};
let attempt = 0;
get('queue').onclick = () => {
  attempt = 0;
  observer.record({ operationId: 'inspection-104', state: 'queued' });
};
get('fail').onclick = () => {
  observer.record({ operationId: 'inspection-104', state: 'sending', attempt: ++attempt });
  observer.record({ operationId: 'inspection-104', state: 'failed', code: 'network' });
};
get('retry').onclick = () => {
  observer.record({ operationId: 'inspection-104', state: 'sending', attempt: ++attempt });
  observer.record({ operationId: 'inspection-104', state: 'succeeded' });
};
get('export').onclick = () => {
  get('report').textContent = observer.exportReport();
};
get('clear').onclick = () => {
  observer.clear();
  get('report').textContent = 'Session cleared.';
};
observer.subscribe(() => {
  const snapshot = observer.getSnapshot();
  get('counts').textContent =
    `${snapshot.counts.queued} queued  /  ${snapshot.counts.failed} failed  /  ${snapshot.counts.succeeded} confirmed`;
  get('timeline').replaceChildren(
    ...snapshot.events.map((event) => {
      const row = document.createElement('li');
      row.textContent = `${new Date(event.at).toLocaleTimeString()}   ${event.state}   attempt ${event.attempt}${event.code ? ` · ${event.code}` : ''}`;
      return row;
    }),
  );
});
