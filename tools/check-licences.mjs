// F-029-T01: fails when a production dependency in the lock file has a licence outside docs/licences.json, or none.
// Dev-only packages (`"dev": true`, the `--omit=dev` view) are ignored. `OR` picks the best alternative, `AND` needs all.
// Parentheses are not parsed: an expression with them fails closed (list the package as an exception).
// docs/licences.json: { "allowed": [SPDX ids], "exceptions": [{ "package": name, "reason": why }] }; an exception
// covers every version of its package and needs a reason.
// Options: --lock=<package-lock.json> --allow=<licences.json> (defaults: the repository's own).
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** True when the SPDX expression is satisfied by the allowed identifiers. */
export function licenceAllowed(expression, allowed) {
  const ids = new Set(allowed);
  if (/[()]/.test(expression)) return false;
  return expression
    .split(/\s+OR\s+/)
    .some((alt) => alt.split(/\s+AND\s+/).every((id) => ids.has(id.trim())));
}

/** Problems for the production packages of a lock file's `packages` map. */
export function licenceProblems(lock, policy) {
  const exceptions = policy.exceptions ?? [];
  const exempt = new Set(exceptions.map((e) => e.package));
  const problems = exceptions
    .filter((e) => typeof e.reason !== 'string' || !e.reason.trim())
    .map((e) => `exception ${e.package}: no reason given`);
  for (const [path, info] of Object.entries(lock.packages ?? {})) {
    if (path === '' || info.dev) continue;
    const name = path.replace(/^.*node_modules\//, '');
    if (exempt.has(name)) continue;
    const licence = typeof info.license === 'string' ? info.license.trim() : '';
    if (!licence) problems.push(`${name}@${info.version ?? '?'}: unknown licence`);
    else if (!licenceAllowed(licence, policy.allowed)) problems.push(`${name}@${info.version ?? '?'}: ${licence} is not in the allow-list`);
  }
  return problems;
}

function main() {
  const arg = (key, fallback) => process.argv.find((a) => a.startsWith(`--${key}=`))?.slice(key.length + 3) ?? fallback;
  const lock = JSON.parse(readFileSync(arg('lock', 'package-lock.json'), 'utf8'));
  const policy = JSON.parse(readFileSync(arg('allow', 'docs/licences.json'), 'utf8'));
  const problems = licenceProblems(lock, policy);
  if (problems.length) {
    console.error(`Production dependency licences outside docs/licences.json:\n${problems.map((p) => `- ${p}`).join('\n')}`);
    return 1;
  }
  console.log('All production dependency licences are in the allow-list.');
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
