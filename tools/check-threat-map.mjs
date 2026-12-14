// F-028-T01: validates the threat map (docs/security/agentic-threats.md). Each table row needs evidence: a cited test file
// that exists (a backticked path ending in .ts, .mjs or .js) or a gap record (an ID such as F-028) that is still open.
// Any [BF]-NNN in the evidence cell counts as a gap (a task ID such as F-028-T02 reads as F-028).
// A gap citing a closed (archived) or unknown record fails. Until the map exists (F-028-T02) the check passes and says so.
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAP = 'docs/security/agentic-threats.md';

function archived(root, id) {
  const dir = join(root, 'docs/archive');
  if (!existsSync(dir)) return false;
  const heading = new RegExp(`^#+ .*\\b${id}\\b`, 'm');
  return readdirSync(dir)
    .filter((f) => /^backlog-\d{4}\.md$/.test(f))
    .some((f) => heading.test(readFileSync(join(dir, f), 'utf8')));
}

/** Problems found in the map under `root`; an empty list means the map is valid. */
export function checkThreatMap(root) {
  const file = join(root, MAP);
  if (!existsSync(file)) return null;
  const problems = [];
  const separator = (l) => /^\|[\s:|-]+\|?$/.test(l ?? '');
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  // A table row followed by a separator line is a header, so a map may hold more than one table.
  const rows = lines
    .filter((l, i) => l.startsWith('|') && !separator(l) && !separator(lines[i + 1]))
    .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
  for (const [risk, ...rest] of rows) {
    const evidence = rest.join(' | ');
    const tests = [...evidence.matchAll(/`([^`\s]+\.(?:ts|mjs|js))`/g)].map((m) => m[1]);
    const gaps = [...evidence.matchAll(/\b([BF]-\d{3})\b/g)].map((m) => m[1]);
    if (!tests.length && !gaps.length) problems.push(`"${risk}": no cited test and no gap record`);
    for (const t of tests) if (!existsSync(join(root, t))) problems.push(`"${risk}": cited test ${t} does not exist`);
    for (const id of gaps) {
      if (existsSync(join(root, 'docs/work/records', `${id}.md`))) continue;
      problems.push(
        archived(root, id)
          ? `"${risk}": gap ${id} cites a closed record`
          : `"${risk}": gap ${id} cites no known record`,
      );
    }
  }
  return problems;
}

function main() {
  const at = process.argv.indexOf('--root');
  if (at > 0 && !process.argv[at + 1]) {
    console.error('Usage: node tools/check-threat-map.mjs [--root <folder>]');
    return 1;
  }
  const problems = checkThreatMap(at > 0 ? process.argv[at + 1] : process.cwd());
  if (problems === null) {
    console.log(`No ${MAP} yet (F-028-T02): nothing to check.`);
    return 0;
  }
  if (problems.length) {
    console.error(`Threat map problems in ${MAP}:\n${problems.map((p) => `- ${p}`).join('\n')}`);
    return 1;
  }
  console.log('Threat map: every row cites an existing test or an open gap record.');
  return 0;
}

const direct = (() => {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1] ?? '');
  } catch {
    return false;
  }
})();
if (direct) process.exitCode = main();
