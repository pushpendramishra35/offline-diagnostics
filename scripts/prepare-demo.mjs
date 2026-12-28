import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve, sep } from 'node:path';

// Install the actual tarball into a separate consumer. Never alias package imports to src.
const root = resolve(import.meta.dirname, '..');
const consumer = resolve(root, '.demo');
if (!consumer.startsWith(root + sep) || consumer !== resolve(root, '.demo'))
  throw new Error('Invalid demo directory');
// This directory contains generated consumers only. A clean install prevents a
// previous same-version tarball from masking changed exports in a later build.
rmSync(consumer, { recursive: true, force: true });
mkdirSync(consumer, { recursive: true });
function npm(args, cwd = root) {
  const cli = process.env.npm_execpath;
  if (!cli) throw new Error('Run through npm run demo:prepare');
  const result = spawnSync(process.execPath, [cli, ...args], { cwd, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`npm ${args[0]} failed`);
}
npm(['pack', '--ignore-scripts', '--pack-destination', consumer]);
writeFileSync(
  resolve(consumer, 'package.json'),
  JSON.stringify(
    {
      name: 'diagnostics-browser-consumer',
      private: true,
      type: 'module',
      dependencies: {
        '@pushpendra/offline-diagnostics': 'file:./pushpendra-offline-diagnostics-0.1.0.tgz',
      },
    },
    null,
    2,
  ),
);
npm(['install', '--ignore-scripts', '--offline', '--no-audit', '--no-fund'], consumer);
for (const file of ['index.html', 'main.ts', 'style.css'])
  copyFileSync(resolve(root, 'examples/browser', file), resolve(consumer, file));
const exercise = `const d = createDiagnostics(); d.record({operationId: 'private-id', state: 'queued'}); if (d.getSnapshot().counts.queued !== 1 || d.exportReport().includes('private-id')) throw new Error('Package smoke failed'); console.log('Installed package: passed');`;
writeFileSync(
  resolve(consumer, 'smoke.mjs'),
  `import { createDiagnostics } from '@pushpendra/offline-diagnostics';\n${exercise}\n`,
);
writeFileSync(
  resolve(consumer, 'smoke.cjs'),
  `const { createDiagnostics } = require('@pushpendra/offline-diagnostics');\n${exercise}\n`,
);
writeFileSync(
  resolve(consumer, 'smoke.mts'),
  `import { createDiagnostics, type DiagnosticSnapshot } from '@pushpendra/offline-diagnostics';\nimport { useDiagnostics } from '@pushpendra/offline-diagnostics/react';\nconst snapshot: DiagnosticSnapshot = createDiagnostics().getSnapshot();\nvoid snapshot; void useDiagnostics;\n`,
);
