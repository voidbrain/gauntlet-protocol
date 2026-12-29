#!/usr/bin/env node
import { resolve, dirname, relative, join } from 'node:path';
import { existsSync, readFileSync, writeFileSync, mkdirSync, lstatSync, renameSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  readJSON,
  readEvidence,
  validatePack,
  validateProfile,
  validateRegistry,
  validateLimits,
  defaults,
  plan,
  executeWithEvidence,
  defaultEvidenceDirectory,
  writeEvidence,
  compare,
  exportProfile,
  catalog,
  catalogMarkdown,
  listPackFiles,
  inspectMachine,
  validateExecutionEnvironment,
  inspectFailures,
  emptyLedger,
  mergeRun,
  pendingCases,
  runtimeHash,
  scenarioHash,
  validateReport,
  checkToolReferences,
  countToolReferences,
  parseToolsSnapshot,
  preflightNightInputs,
  buildNightPlan,
  formatNightPlan,
  runNightPlan,
  summarizeNightRun,
  formatNightSummary,
  scoutCandidates,
  formatScoutReport,
  newPack,
} from '../dist/index.js';
const [command, ...args] = process.argv.slice(2),
  options = {};
try {
  if (command === '--help' || command === '-h' || command === 'help') {
    console.log(
      [
        'Usage: gauntlet <command> [options]',
        '',
        'Commands:',
        '  machine, validate, index, plan, run, inspect-failures, compare, qualify, ledger, identity, pending',
        '  new-pack       Write a pack skeleton (--name=<name> [--dir=examples]) with an Italian and an English case',
        '  night-plan     Propose a sequential overnight queue fitting a time window (runs nothing)',
        '  night-run      Execute an approved night plan sequentially with end-time guard and unload steps',
        '  night-summary  Print the morning summary and exact gauntlet ledger merge commands',
        '  scout          List new or updated open-weight model candidates fitting your machines (proposes only)',
      ].join('\n'),
    );
    process.exit(0);
  }
  const allowed = {
    'inspect-failures': ['directory', 'report'],
    machine: ['id', 'version'],
    validate: ['pack', 'profile', 'registry', 'machine-profile', 'scenario', 'tools'],
    index: ['packs', 'reports', 'out', 'check'],
    'new-pack': ['name', 'dir'],
    plan: [
      'pack',
      'profile',
      'registry',
      'limits',
      'allow-models',
      'allow-expensive',
      'machine-profile',
      'scenario',
      'only',
    ],
    run: [
      'pack',
      'profile',
      'registry',
      'limits',
      'out',
      'execute',
      'allow-models',
      'allow-expensive',
      'telemetry',
      'sample-ms',
      'fresh',
      'cache-dir',
      'max-age-hours',
      'source-key',
      'machine-profile',
      'scenario',
      'confirm-scenario',
      'capture-failures',
      'only',
      'pending',
      'ledger',
      'max-age-days',
      'resume',
      'cases',
    ],
    compare: ['reports'],
    ledger: ['ledger', 'report', 'pack', 'source-key'],
    identity: ['report'],
    pending: [
      'packs',
      'ledger',
      'profile',
      'max-age-days',
      'json',
      'model-digest',
      'runtime-hash',
      'scenario-hash',
      'source-key',
    ],
    qualify: ['report', 'review', 'requirements', 'out'],
    scout: [
      'machines',
      'ledger',
      'profiles',
      'query',
      'since-days',
      'context',
      'allow-licences',
      'allow-unknown-licence',
      'sources',
      'limit',
      'catalog',
      'json',
      'out',
    ],
    'night-plan': [
      'ledger',
      'packs',
      'profiles',
      'limits',
      'window',
      'window-date',
      'priorities',
      'reports',
      'max-age-days',
      'unload-gap-minutes',
      'now',
      'out',
      'json',
      'model-digest',
      'runtime-hash',
      'scenario-hash',
      'source-key',
    ],
    'night-run': [
      'plan',
      'out-dir',
      'execute',
      'allow-models',
      'allow-expensive',
      'registry',
      'machine-profile',
      'scenario',
      'confirm-scenario',
      'json',
    ],
    'night-summary': ['run', 'ledger', 'json'],
  };
  if (!allowed[command])
    throw Error(
      'Use machine, validate, index, new-pack, plan, run, inspect-failures, compare, qualify, ledger, identity, pending, night-plan, night-run or night-summary',
    );
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    const m = /^--([a-z-]+)(?:=(.+))?$/.exec(arg);
    if (!m || !allowed[command].includes(m[1]) || Object.hasOwn(options, m[1]))
      throw Error('Unknown or duplicate argument');
    const boolean = [
      'execute',
      'allow-models',
      'allow-expensive',
      'check',
      'fresh',
      'telemetry',
      'confirm-scenario',
      'json',
      'pending',
      'allow-unknown-licence',
    ].includes(m[1]);
    let value = m[2];
    if (!boolean && value === undefined && i + 1 < args.length && !args[i + 1].startsWith('--')) {
      i += 1;
      value = args[i];
    }
    if (boolean === !!value) throw Error('Invalid argument value');
    options[m[1]] = boolean ? true : value;
  }
  const required = (k) => {
    if (typeof options[k] !== 'string') throw Error('Missing --' + k);
    return options[k];
  };
  const load = (k) => readJSON(resolve(required(k)));
  if (command === 'inspect-failures')
    console.log(
      JSON.stringify(
        inspectFailures(required('directory'), options.report ? readEvidence(options.report) : undefined),
        null,
        2,
      ),
    );
  else if (command === 'ledger') {
    // Records the cases a saved report ran into the consumer's ledger (created when missing).
    const path = resolve(required('ledger'));
    const ledger = existsSync(path) ? readJSON(path) : emptyLedger();
    if (lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink())
      throw Error('Ledger path must be a regular file, not a symlink');
    const merged = mergeRun(ledger, readEvidence(required('report')), load('pack'), {
      ...(options['source-key'] !== undefined ? { sourceKey: options['source-key'] } : {}),
    });
    const next = merged.ledger;
    const temporary = path + '.' + process.pid + '.tmp';
    writeFileSync(temporary, JSON.stringify(next, null, 2) + '\n', { flag: 'wx' });
    renameSync(temporary, path);
    console.log(JSON.stringify({ ledger: path, entries: next.entries.length, changes: merged.changes }));
  } else if (command === 'identity') {
    // Prints the run identity a saved report would record, for `pending --model-digest/--runtime-hash/--scenario-hash`.
    const report = validateReport(readEvidence(required('report')));
    console.log(
      JSON.stringify(
        {
          modelDigest: report.modelDigest,
          runtimeHash: runtimeHash(report),
          scenarioHash: scenarioHash(report.environment),
        },
        null,
        2,
      ),
    );
  } else if (command === 'pending') {
    // Lists cases with no covering run, one per line (or --json); exits 1 when any are pending.
    const days = options['max-age-days'];
    if (days !== undefined && !/^\d+$/.test(days)) throw Error('Invalid --max-age-days');
    const ledgerPath = resolve(required('ledger'));
    const list = pendingCases(
      required('packs')
        .split(',')
        .map((p) => readJSON(resolve(p))),
      existsSync(ledgerPath) ? readJSON(ledgerPath) : emptyLedger(),
      {
        ...(options.profile ? { profile: validateProfile(load('profile')) } : {}),
        ...(days !== undefined ? { maxAgeMs: Number(days) * 86400000 } : {}),
        // Intended identity (B-002): a flag left out does not constrain; --scenario-hash=none asks for a run without one.
        ...(options['model-digest'] !== undefined ? { modelDigest: options['model-digest'] } : {}),
        ...(options['runtime-hash'] !== undefined ? { runtimeHash: options['runtime-hash'] } : {}),
        ...(options['scenario-hash'] !== undefined
          ? { scenarioHash: options['scenario-hash'] === 'none' ? null : options['scenario-hash'] }
          : {}),
        ...(options['source-key'] !== undefined ? { sourceKey: options['source-key'] } : {}),
      },
    );
    if (options.json) console.log(JSON.stringify(list, null, 2));
    else for (const p of list) console.log(`${p.pack}/${p.case} (${p.reason})`);
    if (list.length) process.exitCode = 1;
  } else if (command === 'machine')
    console.log(JSON.stringify(inspectMachine(required('id'), options.version ?? '1.0.0'), null, 2));
  else if (command === 'index') {
    // A folder in --packs stands for every pack file in it, so a new pack needs no edit here.
    const sourcePaths = required('packs')
      .split(',')
      .flatMap((p) => (lstatSync(resolve(p)).isDirectory() ? listPackFiles(resolve(p)) : [p]));
    const entries = catalog(
      sourcePaths.map((p) => validatePack(readJSON(resolve(p)))),
      options.reports ? options.reports.split(',').map((p) => readEvidence(resolve(p))) : [],
    );
    const sources = Object.fromEntries(
      sourcePaths.map((path) => {
        const pack = validatePack(readJSON(resolve(path)));
        return [
          pack.id,
          relative(options.out ? dirname(resolve(options.out)) : process.cwd(), resolve(path)).replaceAll('\\', '/'),
        ];
      }),
    );
    const rendered = catalogMarkdown(entries, sources);
    if (!options.out) console.log(rendered);
    else {
      const out = resolve(options.out);
      if (!out.endsWith('.md') || out.split(/[\\/]/).includes('.git'))
        throw Error('Index requires Markdown outside git metadata');
      if (options.check) {
        if (!existsSync(out) || readFileSync(out, 'utf8') !== rendered) throw Error('Generated test index is stale');
        console.log('Test index current');
      } else {
        if (existsSync(out) && !readFileSync(out, 'utf8').startsWith('<!-- Generated from executable packs;'))
          throw Error('Refusing to overwrite a non-generated file');
        mkdirSync(dirname(out), { recursive: true });
        writeFileSync(out, rendered);
        console.log(JSON.stringify({ index: out, cases: entries.length }));
      }
    }
  } else if (command === 'new-pack') {
    console.log(JSON.stringify(newPack({ name: required('name'), ...(options.dir ? { dir: options.dir } : {}) })));
    console.log('Next: replace the example cases, then run npm run index:build and commit docs/test-index.md.');
  } else if (command === 'compare')
    console.log(
      JSON.stringify(
        compare(
          required('reports')
            .split(',')
            .map((p) => readEvidence(resolve(p))),
        ),
        null,
        2,
      ),
    );
  else if (command === 'qualify') {
    writeEvidence(
      required('out'),
      exportProfile(readEvidence(required('report')), load('review'), load('requirements')),
    );
    console.log('Reviewed profile evidence exported; production permissions unchanged.');
  } else if (command === 'scout') {
    const machines = required('machines')
      .split(',')
      .map((p) => readJSON(resolve(p)));
    const ledger =
      options.ledger && existsSync(resolve(options.ledger)) ? readJSON(resolve(options.ledger)) : emptyLedger();
    const profiles = options.profiles ? options.profiles.split(',').map((p) => readJSON(resolve(p))) : [];
    const days = options['since-days'];
    if (days !== undefined && !/^\d+$/.test(days)) throw Error('Invalid --since-days');
    const limit = options.limit;
    if (limit !== undefined && !/^\d+$/.test(limit)) throw Error('Invalid --limit');
    const context = options.context;
    if (context !== undefined && !/^\d+$/.test(context)) throw Error('Invalid --context');
    const sources = options.sources ? options.sources.split(',') : undefined;
    const allowedLicences = options['allow-licences'] ? options['allow-licences'].split(',') : undefined;
    const catalogEntries = options.catalog ? readJSON(resolve(options.catalog)) : undefined;
    const report = await scoutCandidates({
      machines,
      ledger,
      profiles,
      ...(options.query ? { query: options.query } : {}),
      ...(days !== undefined ? { sinceDays: Number(days) } : {}),
      ...(limit !== undefined ? { limit: Number(limit) } : {}),
      ...(context !== undefined ? { contextTokens: Number(context) } : {}),
      ...(sources ? { sources } : {}),
      ...(allowedLicences ? { allowedLicences } : {}),
      ...(options['allow-unknown-licence'] ? { allowUnknownLicence: true } : {}),
      ...(catalogEntries ? { catalog: catalogEntries } : {}),
    });
    const rendered = options.json ? JSON.stringify(report, null, 2) + '\n' : formatScoutReport(report);
    if (options.out) {
      const out = resolve(options.out);
      if (out.split(/[\\/]/).includes('.git')) throw Error('Refusing to write inside .git');
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, rendered);
      console.log(JSON.stringify({ out, candidates: report.candidates.length, proposalOnly: true }));
    } else process.stdout.write(rendered);
  } else if (command === 'night-plan') {
    const days = options['max-age-days'];
    if (days !== undefined && !/^\d+$/.test(days)) throw Error('Invalid --max-age-days');
    const gap = options['unload-gap-minutes'];
    if (gap !== undefined && !/^\d+$/.test(gap)) throw Error('Invalid --unload-gap-minutes');
    const nowMs = options.now !== undefined ? Date.parse(options.now) : Date.now();
    if (Number.isNaN(nowMs)) throw Error('Invalid --now timestamp');
    const preflight = preflightNightInputs({
      packPaths: required('packs').split(','),
      profilePaths: required('profiles').split(','),
      limitsPath: required('limits'),
      ledgerPath: required('ledger'),
      ...(options.priorities ? { prioritiesPath: options.priorities } : {}),
      ...(options.reports ? { reportPaths: options.reports.split(',') } : {}),
    });
    if (!preflight.ok || !preflight.limits) {
      const lines = ['Night-plan preflight failed:'];
      for (const issue of preflight.issues) lines.push(`  - [${issue.kind}] ${issue.message}\n    Fix: ${issue.fix}`);
      throw Error(lines.join('\n'));
    }
    const packPaths = new Map(preflight.packs.map((p) => [p.value.id, p.path]));
    const profilePaths = new Map(preflight.profiles.map((p) => [p.value.id, p.path]));
    const nightPlan = buildNightPlan({
      packs: preflight.packs.map((p) => p.value),
      profiles: preflight.profiles.map((p) => p.value),
      ledger: preflight.ledger,
      limits: preflight.limits,
      limitsPath: options.limits,
      reports: preflight.reports,
      ...(preflight.priorities ? { priorities: preflight.priorities } : {}),
      ...(options.window ? { window: options.window } : {}),
      ...(options['window-date'] ? { windowDate: options['window-date'] } : {}),
      ...(days !== undefined ? { maxAgeDays: Number(days) } : {}),
      ...(gap !== undefined ? { unloadGapMinutes: Number(gap) } : {}),
      now: nowMs,
      packPaths,
      profilePaths,
      ...(options['model-digest'] !== undefined ? { modelDigest: options['model-digest'] } : {}),
      ...(options['runtime-hash'] !== undefined ? { runtimeHash: options['runtime-hash'] } : {}),
      ...(options['scenario-hash'] !== undefined
        ? { scenarioHash: options['scenario-hash'] === 'none' ? null : options['scenario-hash'] }
        : {}),
      ...(options['source-key'] !== undefined ? { sourceKey: options['source-key'] } : {}),
    });
    if (options.out) {
      const outPath = resolve(options.out);
      if (!outPath.endsWith('.json') || outPath.split(/[\\/]/).includes('.git'))
        throw Error('Plan output requires a .json path outside git metadata');
      if (lstatSync(outPath, { throwIfNoEntry: false })?.isSymbolicLink())
        throw Error('Plan output path must not be a symlink');
      mkdirSync(dirname(outPath), { recursive: true, mode: 0o700 });
      writeFileSync(outPath, JSON.stringify(nightPlan, null, 2) + '\n', { mode: 0o600 });
    }
    if (options.json) console.log(JSON.stringify(nightPlan, null, 2));
    else console.log(formatNightPlan(nightPlan));
  } else if (command === 'night-run') {
    if (!options.execute) throw Error('Execution is explicit: --execute --plan=<plan.json> --out-dir=<dir>');
    const planDoc = load('plan');
    const outDir = resolve(required('out-dir'));
    const cliPath = fileURLToPath(import.meta.url);
    const runRecord = await runNightPlan(planDoc, {
      outDir,
      executeStage: async (ctx) => {
        if (!ctx.stage.packPath || !ctx.stage.profilePath)
          return { exitCode: 1, error: `Stage ${ctx.stage.id} is missing packPath or profilePath` };
        const stageLimitsPath = join(outDir, `${ctx.stage.id}.limits.json`);
        const stageCasesPath = join(outDir, `${ctx.stage.id}.cases.json`);
        // The plan names the cases (at most the owner's maxCases), so the whole pack is in range for the report.
        const stageLimits = {
          ...ctx.plan.limits,
          maxCases: validatePack(readJSON(ctx.stage.packPath)).cases.length,
          caseMs: Math.min(900000, ctx.firstCaseBudgetMs),
          // The stage ends with the window, whatever is left of its cases.
          suiteMs: Math.max(10, Math.min(ctx.plan.limits.suiteMs, ctx.windowLeftMs)),
        };
        writeFileSync(stageLimitsPath, JSON.stringify(stageLimits, null, 2) + '\n', { mode: 0o600 });
        writeFileSync(stageCasesPath, JSON.stringify(ctx.stage.pendingCases) + '\n', { mode: 0o600 });
        try {
          const childArgs = [
            cliPath,
            'run',
            `--pack=${ctx.stage.packPath}`,
            `--profile=${ctx.stage.profilePath}`,
            `--limits=${stageLimitsPath}`,
            `--cases=${stageCasesPath}`,
            `--out=${ctx.reportPath}`,
            '--execute',
            ...(options['allow-models'] ? ['--allow-models'] : []),
            ...(options['allow-expensive'] ? ['--allow-expensive'] : []),
            ...(options.registry ? [`--registry=${options.registry}`] : []),
            ...(options['machine-profile'] ? [`--machine-profile=${options['machine-profile']}`] : []),
            ...(options.scenario ? [`--scenario=${options.scenario}`] : []),
            ...(options['confirm-scenario'] ? ['--confirm-scenario'] : []),
          ];
          const child = spawnSync(process.execPath, childArgs, { encoding: 'utf8' });
          return {
            exitCode: child.status ?? 1,
            // A finished run prints its result, whatever the answers; without one it crashed.
            ...(child.status !== 0 && !child.stdout?.trim()
              ? { error: child.stderr?.trim() || 'The run stopped without a result' }
              : {}),
          };
        } finally {
          rmSync(stageLimitsPath, { force: true });
          rmSync(stageCasesPath, { force: true });
        }
      },
    });
    if (options.json) console.log(JSON.stringify(runRecord, null, 2));
    else console.log(formatNightSummary(summarizeNightRun(runRecord)));
    // B-016-T02: a night where nothing ran (every stage skipped) is not a success either. B-019: wrong answers are one.
    const has = (status) => runRecord.stages.some((s) => s.status === status);
    if (has('failed') || !(has('passed') || has('measured'))) process.exitCode = 1;
  } else if (command === 'night-summary') {
    const summary = summarizeNightRun(load('run'), {
      ...(options.ledger ? { ledgerPath: options.ledger } : {}),
    });
    if (options.json) console.log(JSON.stringify(summary, null, 2));
    else console.log(formatNightSummary(summary));
  } else {
    if (!!options['machine-profile'] !== !!options.scenario)
      throw Error('Machine profile and scenario must be supplied together');
    const environment = options.scenario
      ? validateExecutionEnvironment({ machine: load('machine-profile'), scenario: load('scenario') })
      : undefined;
    let pack = validatePack(load('pack'));
    if (options.only) {
      const ids = options.only.split(',');
      if (new Set(ids).size !== ids.length || ids.some((id) => !pack.cases.some((c) => c.id === id)))
        throw Error('Unknown or duplicate selected case');
      pack = { ...pack, id: pack.id + ':selected', cases: pack.cases.filter((c) => ids.includes(c.id)) };
    }
    const profile = options.profile ? validateProfile(load('profile')) : null,
      registry = options.registry ? validateRegistry(load('registry'), dirname(resolve(options.registry))) : undefined,
      limits = options.limits ? validateLimits(load('limits')) : defaults,
      flags = { allowModels: !!options['allow-models'], allowExpensive: !!options['allow-expensive'], environment };
    let toolsChecked;
    if (command === 'validate' && options.tools) {
      const failures = checkToolReferences(pack, parseToolsSnapshot(load('tools')));
      if (failures.length) {
        console.error(failures.join('\n'));
        throw Error('Stale tool references: ' + failures.length);
      }
      toolsChecked = countToolReferences(pack);
      if (!toolsChecked) throw Error('No case names a tool: --tools checked nothing');
    }
    if (command === 'validate')
      console.log(
        JSON.stringify({
          valid: true,
          pack: pack.id,
          cases: pack.cases.length,
          profile: profile?.id ?? null,
          environment: environment ?? null,
          environmentVerified: false,
          ...(toolsChecked === undefined ? {} : { toolsChecked }),
        }),
      );
    else if (command === 'plan') console.log(JSON.stringify(plan(pack, profile, limits, flags), null, 2));
    else {
      if (!options.execute) throw Error('Execution is explicit: --execute --out=new.json');
      if (!!options.pending !== !!options.ledger) throw Error('--pending and --ledger must be supplied together');
      const pendingDays = options['max-age-days'];
      if (pendingDays !== undefined && (!options.pending || !/^\d+$/.test(pendingDays)))
        throw Error('Invalid --max-age-days');
      const pendingLedgerPath = options.ledger ? resolve(options.ledger) : null;
      const result = await executeWithEvidence(pack, profile, limits, {
        ...flags,
        scenarioConfirmed: options['confirm-scenario'] === true,
        execute: true,
        packDirectory: dirname(resolve(options.pack)),
        registry,
        output: required('out'),
        cacheDirectory: options['cache-dir'] ?? defaultEvidenceDirectory(),
        maxAgeMs: options['max-age-hours'] ? Number(options['max-age-hours']) * 3600000 : undefined,
        forceFresh: !!options.fresh,
        captureFailures: options['capture-failures'],
        sourceKey: options['source-key'],
        telemetry: !!options.telemetry,
        sampleMs: options['sample-ms'] ? Number(options['sample-ms']) : undefined,
        ...(pendingLedgerPath
          ? {
              pendingLedger: existsSync(pendingLedgerPath) ? readJSON(pendingLedgerPath) : emptyLedger(),
              ...(pendingDays === undefined ? {} : { pendingMaxAgeMs: Number(pendingDays) * 86400000 }),
            }
          : {}),
        ...(options.cases ? { onlyCases: load('cases') } : {}),
        ...(options.resume ? { resume: readEvidence(resolve(options.resume)) } : {}),
      });
      console.log(
        JSON.stringify({
          id: result.report.id,
          kind: result.kind,
          passed: result.report.passed,
          complete: result.report.complete,
          out: options.out,
          reason: result.reason,
          performanceMeasuredNow: result.performanceMeasuredNow,
        }),
      );
      if (!result.report.passed) process.exitCode = 1;
    }
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Gauntlet failed');
  // pending and ledger keep exit 1 for "cases pending"; their errors exit 2 so a consumer can tell them apart.
  process.exitCode = ['pending', 'ledger', 'identity'].includes(command) ? 2 : 1;
}
