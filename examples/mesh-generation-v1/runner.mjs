// Reference runner for mesh-generation cases, registered as `mesh-generation-reference` (F-038-T03):
//   node examples/mesh-generation-v1/runner.mjs {report} {configuration} {budget} {case}
//     [--tasks=DIR] [--images=DIR] [--workflow=FILE] [--out=DIR] [--ollama=URL] [--unload-ollama] [--poll-ms=N]
// Runtime A (docs/decisions/mesh-generation.md): TRELLIS.2 through the local ComfyUI on loopback, never another host.
// One case per call: refuse while Ollama holds a model (or unload it with --unload-ollama); for a text-to-3D case make
// the input image first with the F-021 image workflow and free ComfyUI; check a committed input image by its sha256;
// upload the input, submit the committed image-to-3D workflow (workflow.json, recorded by F-038-T02) with the case's
// seed, fetch the GLB, free ComfyUI, grade it (grade.mjs, deterministic) and store the GLB with its record (seed,
// workflow sha256, generator name and version, input and mesh sha256, grade) outside the repository (default
// ~/gauntlet-mesh-runs). A stopped ComfyUI or Ollama, a missing workflow, a changed input or a failed generation is an
// `error` result naming the cause on stderr. The appearance judge (V) runs after the runs, on these records: judge.mjs.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkOllama,
  comfyClient,
  defaultOllama,
  loopback,
  modelDigest as imageModelDigest,
  outsideRepository,
  steps,
  workflowSha256 as imageWorkflowSha256,
} from '../image-generation-v1/comfy.mjs';
import { gradeMesh, validateMeshTask } from './grade.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const [out, configurationFile, budgetFile, caseFile, ...flags] = process.argv.slice(2);
const flag = (name) => flags.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3);
const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const hash = (value) => sha256(JSON.stringify(value));
const started = Date.now();
const profile = JSON.parse(readFileSync(configurationFile, 'utf8'));
const budget = JSON.parse(readFileSync(budgetFile, 'utf8'));
const current = JSON.parse(readFileSync(caseFile, 'utf8'));
const pollMs = Number(flag('poll-ms') ?? 500);
const remaining = () => Math.max(1000, budget.timeoutMs - (Date.now() - started) - 5000);

const report = (fields) =>
  writeFileSync(
    out,
    JSON.stringify({
      schemaVersion: 1,
      layer: 'model',
      caseHash: hash(current),
      configurationHash: hash(profile),
      sourceStable: true,
      ...fields,
    }),
  );

function readWorkflow(file) {
  if (!existsSync(file))
    throw Error('No image-to-3D workflow at ' + file + ': F-038-T02 records the TRELLIS.2 ComfyUI workflow there');
  const bytes = readFileSync(file);
  const value = JSON.parse(String(bytes));
  const ref = (r) => r && typeof value.graph?.[r.node]?.inputs === 'object' && typeof r.input === 'string';
  if (
    value.schemaVersion !== 1 ||
    typeof value.generator?.name !== 'string' ||
    typeof value.generator?.version !== 'string' ||
    !ref(value.image) ||
    !ref(value.seed) ||
    !value.graph[value.output]
  )
    throw Error('Invalid image-to-3D workflow: ' + file);
  return { ...value, sha256: sha256(bytes) };
}

// ComfyUI calls the image client does not make: upload an input image, submit a graph, fetch its GLB.
function meshClient(endpoint) {
  const base = loopback(endpoint, 'ComfyUI endpoint');
  const call = async (path, init = {}) => {
    let response;
    try {
      response = await fetch(new URL(path, base), {
        redirect: 'error',
        signal: AbortSignal.timeout(remaining()),
        ...init,
      });
    } catch (error) {
      if (['ECONNREFUSED', 'ECONNRESET'].includes(error?.cause?.code))
        throw Error('ComfyUI is not running at ' + base.href + ': start Comfy Desktop (it serves 127.0.0.1:8188)');
      throw error;
    }
    if (!response.ok) throw Error('ComfyUI ' + path.split('?')[0] + ' returned ' + response.status);
    return response;
  };
  const json = async (path, body) =>
    (
      await call(
        path,
        body === undefined
          ? {}
          : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) },
      )
    ).json();
  return {
    async upload(bytes) {
      const form = new FormData();
      form.append('image', new Blob([bytes], { type: 'image/png' }), 'gauntlet-' + sha256(bytes).slice(0, 16) + '.png');
      form.append('type', 'input');
      form.append('overwrite', 'true');
      const uploaded = await (await call('/upload/image', { method: 'POST', body: form })).json();
      if (typeof uploaded?.name !== 'string') throw Error('ComfyUI upload returned no file name');
      return uploaded.subfolder ? uploaded.subfolder + '/' + uploaded.name : uploaded.name;
    },
    async generate(workflow, inputName, seed) {
      const graph = structuredClone(workflow.graph);
      graph[workflow.image.node].inputs[workflow.image.input] = inputName;
      graph[workflow.seed.node].inputs[workflow.seed.input] = seed;
      const queued = await json('/prompt', { prompt: graph, client_id: 'gauntlet-mesh-runner' });
      const promptId = String(queued?.prompt_id ?? '');
      if (!promptId) throw Error('ComfyUI returned no prompt id');
      const begin = Date.now();
      for (;;) {
        const entry = (await json('/history/' + encodeURIComponent(promptId)))?.[promptId];
        if (entry?.status?.status_str === 'error') {
          const failure = (entry.status.messages ?? []).find(([kind]) => kind === 'execution_error')?.[1] ?? {};
          throw Error(
            'ComfyUI mesh generation failed in ' +
              String(failure.node_type ?? 'an unknown node') +
              ': ' +
              String(failure.exception_message ?? 'no message').trim(),
          );
        }
        if (entry?.status?.completed) {
          const file = Object.values(entry.outputs?.[workflow.output] ?? {})
            .flat()
            .find((item) => typeof item?.filename === 'string' && item.filename.endsWith('.glb'));
          if (!file) throw Error('ComfyUI finished without a GLB');
          const query = new URLSearchParams({
            filename: file.filename,
            subfolder: String(file.subfolder ?? ''),
            type: String(file.type ?? 'output'),
          });
          const bytes = Buffer.from(await (await call('/view?' + query)).arrayBuffer());
          if (bytes.length > 512 * 1024 * 1024) throw Error('Generated mesh exceeds 512 MiB');
          return { bytes, promptId, durationMs: Date.now() - begin };
        }
        if (Date.now() - started > budget.timeoutMs - 5000) {
          await json('/interrupt', {}).catch(() => {});
          await json('/queue', { delete: [promptId] }).catch(() => {});
          throw Error('ComfyUI mesh generation timed out');
        }
        await new Promise((done) => setTimeout(done, pollMs));
      }
    },
  };
}

const id = String(current.id);
try {
  const tasks = flag('tasks') ?? join(here, 'tasks');
  const file = join(tasks, id + '.json');
  if (!/^[a-z0-9-]{1,100}$/.test(id) || !existsSync(file)) throw Error('Invalid mesh task: ' + id);
  const task = validateMeshTask(JSON.parse(readFileSync(file, 'utf8')));
  const workflow = readWorkflow(flag('workflow') ?? join(here, 'workflow.json'));
  const runs = outsideRepository(flag('out') ?? join(homedir(), 'gauntlet-mesh-runs'));
  await checkOllama(flag('ollama') ?? defaultOllama, { unload: flags.includes('--unload-ollama') });
  const comfy = comfyClient(profile.endpoint);
  const identity = await comfy.identity();
  let input;
  if (task.input.image) {
    input = readFileSync(join(flag('images') ?? join(here, 'images'), task.input.image));
    if (sha256(input) !== task.input.sha256) throw Error('Input image hash mismatch: ' + task.input.image);
  } else {
    await comfy.checkModels();
    try {
      const image = await comfy.generate(
        {
          id,
          prompt: task.input.prompt,
          seed: task.input.seed,
          width: 1024,
          height: 1024,
          steps,
          checklist: [],
          pixels: [],
        },
        { timeoutMs: remaining(), pollMs },
      );
      input = image.bytes;
    } finally {
      await comfy.free();
    }
  }
  const mesh = meshClient(profile.endpoint);
  let generated;
  try {
    generated = await mesh.generate(workflow, await mesh.upload(input), task.seed);
  } finally {
    await comfy.free();
  }
  const grade = gradeMesh(generated.bytes, task, input);
  const meshSha256 = sha256(generated.bytes);
  const folder = join(runs, id);
  mkdirSync(folder, { recursive: true });
  const stem = join(folder, new Date().toISOString().replace(/[:.]/g, '-') + '-' + meshSha256.slice(0, 12));
  writeFileSync(stem + '.glb', generated.bytes);
  writeFileSync(
    stem + '.json',
    JSON.stringify(
      {
        schemaVersion: 1,
        case: id,
        seed: task.seed,
        input: task.input,
        inputSha256: sha256(input),
        generator: workflow.generator,
        workflowSha256: workflow.sha256,
        runtime: identity.runtime,
        device: identity.device,
        promptId: generated.promptId,
        durationMs: generated.durationMs,
        mesh: stem + '.glb',
        meshSha256,
        grade,
      },
      null,
      2,
    ) + '\n',
  );
  process.stderr.write(
    `${id}: ${grade.status} in ${generated.durationMs} ms` +
      (grade.failures.length ? ', failed ' + grade.failures.join(', ') : '') +
      `, ${stem}.glb\n`,
  );
  report({
    // A text-to-3D case also depends on the F-021 image workflow and its pinned models.
    fixtureHash: hash({
      task,
      workflowSha256: workflow.sha256,
      image: task.input.prompt ? { workflowSha256: imageWorkflowSha256, models: imageModelDigest() } : null,
    }),
    modelDigest: hash(workflow.generator),
    runtimeIdentity:
      identity.runtime + '+mesh-generation-reference-v1+' + workflow.generator.name + '@' + workflow.generator.version,
    complete: true,
    outputTokens: 0,
    results: [{ id, status: grade.status, checks: grade.checks }],
  });
} catch (error) {
  process.stderr.write(String(error?.message ?? error) + '\n');
  report({ complete: false, results: [{ id, status: 'error', checks: 0 }] });
}
