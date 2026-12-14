import { writeFileSync } from 'node:fs';
const [mode, out] = process.argv.slice(2);
if (mode === 'hang') setInterval(() => {}, 1000);
else if (mode === 'overflow') process.stdout.write('x'.repeat(10000));
else if (mode === 'large-evidence')
  writeFileSync(
    out,
    JSON.stringify({
      schemaVersion: 1,
      layer: 'system',
      sourceStable: true,
      complete: true,
      results: Array.from({ length: 50 }, (_, i) => ({ id: 'check' + i, status: 'passed', checks: 1 })),
    }),
  );
else if (mode === 'env') {
  // Passes only when the runner received nothing beyond PATH, HOME and TMPDIR from the host (threat map, credentials).
  // macOS adds __CF_USER_TEXT_ENCODING to every process itself, and Node passes NODE_V8_COVERAGE to every child
  // while coverage runs (npm run test:coverage in CI).
  const allowed = ['PATH', 'HOME', 'TMPDIR', '__CF_USER_TEXT_ENCODING', 'NODE_V8_COVERAGE'];
  const extra = Object.keys(process.env).filter((k) => !allowed.includes(k));
  writeFileSync(
    out,
    JSON.stringify({
      schemaVersion: 1,
      layer: 'system',
      sourceStable: true,
      complete: true,
      results: [{ id: 'env', status: extra.length ? 'failed' : 'passed', checks: 1 }],
    }),
  );
} else if (mode === 'named-failures' || mode === 'named-unstable')
  // F-083: many failed results that each name a long reason; named-unstable also reports changed source.
  writeFileSync(
    out,
    JSON.stringify({
      schemaVersion: 1,
      layer: 'system',
      sourceStable: mode === 'named-failures',
      complete: true,
      results: Array.from({ length: 20 }, (_, i) => ({
        id: 'check' + i,
        status: 'failed',
        checks: 1,
        reason: 'dimension-mismatch: ' + 'x'.repeat(150),
      })),
    }),
  );
else if (mode === 'malformed') writeFileSync(out, '{}');
else {
  writeFileSync(
    out,
    JSON.stringify({
      schemaVersion: 1,
      layer: 'system',
      sourceStable: true,
      complete: true,
      results: [{ id: 'neutral', status: 'passed', checks: 3 }],
    }),
  );
  if (mode === 'nonzero') process.exitCode = 1;
}
