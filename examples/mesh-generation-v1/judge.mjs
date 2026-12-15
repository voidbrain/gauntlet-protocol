// Appearance judge phase of a mesh campaign (F-038-T08; memory plan in docs/decisions/mesh-generation.md, step 4):
//   node examples/mesh-generation-v1/judge.mjs --confirm-costly RECORD.json [RECORD.json ...]
//     [--tasks=DIR] [--ollama=URL] [--unload-ollama] [--timeout-ms=N] [--out=FILE]
// Reads the records runner.mjs wrote beside each GLB: the mesh must match the record's sha256, and the record's
// deterministic grade decides whether it goes to the judge (appearance.mjs). Ollama must hold no model when it starts
// (or pass --unload-ollama); ComfyUI is freed by the runner. Writes the verdicts as JSON to --out or stdout; exits 1
// when any mesh is an error. Loading the judge is costly: it needs --confirm-costly. SIGINT or SIGTERM unloads the judge
// before exiting.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { constants } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkOllama, defaultOllama } from '../image-generation-v1/comfy.mjs';
import { judgeClient } from '../image-generation-v1/grade.mjs';
import { appearancePrompt, judgeMeshes } from './appearance.mjs';
import { validateMeshTask } from './grade.mjs';

const args = process.argv.slice(2);
const flag = (name) => args.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3);
const fail = (message, code = 1) => {
  process.stderr.write(message + '\n');
  process.exit(code);
};
if (!args.includes('--confirm-costly'))
  fail('Judging loads the vision judge (about 8 GB) and runs for minutes: pass --confirm-costly to run it', 2);

const started = new Date();
const tasks = flag('tasks') ?? join(dirname(fileURLToPath(import.meta.url)), 'tasks');
const ollama = flag('ollama') ?? defaultOllama;
const records = args.filter((item) => !item.startsWith('--'));
if (!records.length) fail('Pass the RECORD.json files runner.mjs wrote', 2);

let items;
try {
  items = records.map((file) => {
    const record = JSON.parse(readFileSync(file, 'utf8'));
    const id = String(record.case);
    const taskFile = join(tasks, id + '.json');
    if (!/^[a-z0-9-]{1,100}$/.test(id) || !existsSync(taskFile)) throw Error('Invalid mesh task: ' + id);
    const bytes = readFileSync(String(record.mesh));
    if (createHash('sha256').update(bytes).digest('hex') !== record.meshSha256)
      throw Error('Mesh ' + record.mesh + ' does not match the sha256 in ' + file);
    if (!['passed', 'failed'].includes(record.grade?.status)) throw Error('Record has no grade: ' + file);
    return { id, task: validateMeshTask(JSON.parse(readFileSync(taskFile, 'utf8'))), bytes, grade: record.grade, file };
  });
  await checkOllama(ollama, { unload: args.includes('--unload-ollama') });
} catch (error) {
  fail(String(error?.message ?? error));
}
// A stop signal during a long judge request would leave the judge loaded: unload it once, then exit with the signal.
let stopping = false;
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, async () => {
    if (stopping) return;
    stopping = true;
    await judgeClient(ollama)
      .unload()
      .catch(() => {});
    process.exit(128 + constants.signals[signal]);
  });
let judged;
try {
  judged = await judgeMeshes(items, { endpoint: ollama, timeoutMs: Number(flag('timeout-ms') ?? 300000) });
} catch (error) {
  fail(String(error?.message ?? error));
}
const results = judged.results.map((result, i) => ({ ...result, record: items[i].file }));
for (const result of results)
  process.stderr.write(
    `${result.case}: ${result.status}` +
      (result.judgeMs !== undefined ? ` (judge ${result.judgeMs} ms)` : '') +
      (result.failures.length ? ', failed ' + result.failures.join(', ') : '') +
      (result.mismatches.length ? ', judge disagrees on ' + result.mismatches.join(', ') : '') +
      (result.reason ? ', ' + result.reason : '') +
      ` ${result.record}\n`,
  );
const report = {
  schemaVersion: 1,
  started: started.toISOString(),
  finished: new Date().toISOString(),
  durationMs: Date.now() - started.getTime(),
  judge: judged.identity,
  prompts: Object.fromEntries(items.map((item) => [item.id, appearancePrompt(item.task)])),
  results,
};
const text = JSON.stringify(report, null, 2) + '\n';
if (flag('out')) writeFileSync(flag('out'), text);
else process.stdout.write(text);
if (results.some((result) => result.status === 'error')) process.exitCode = 1;
