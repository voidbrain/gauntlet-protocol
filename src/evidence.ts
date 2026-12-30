import { failureDestination } from './failures.ts';
import { admitEnvironment, type ExecutionEnvironment } from './environments.ts';
import { engineIdentity } from './engine.ts';
import { readdirSync, existsSync, mkdirSync, lstatSync, writeFileSync, renameSync } from 'node:fs';
import { resolve, join, basename, dirname } from 'node:path';
import { arch, platform, hostname, totalmem, cpus, homedir } from 'node:os';
import {
  hash,
  run,
  validatePack,
  validateProfile,
  validateLimits,
  evidenceProfile,
  evidenceDestination,
  readJSON,
  writeEvidence,
  validateReport,
  serverUnreadNote,
  type Pack,
  type Profile,
  type Limits,
  type Registry,
  type Report,
} from './index.ts';
import { inspectRuntime, boundedJSON, type RuntimeIdentity } from './runtimes.ts';
import { pendingCases, runtimeHash, scenarioHash } from './ledger.ts';
import { readServerProcess } from './telemetry.ts';
export interface EvidenceOptions {
  execute: boolean;
  /** The folder of the pack file, which its image paths start from; without it, this package's examples/. */
  packDirectory?: string;
  environment?: ExecutionEnvironment;
  scenarioConfirmed?: boolean;
  allowModels?: boolean;
  allowExpensive?: boolean;
  registry?: Registry;
  fetch?: typeof fetch;
  telemetry?: boolean;
  sampleMs?: number;
  output: string;
  cacheDirectory: string;
  maxAgeMs?: number;
  forceFresh?: boolean;
  captureFailures?: string;
  sourceKey?: string;
  /** Trusted owner-supplied environment attestation; primarily for controlled adapters and fixtures. */
  environmentKey?: string;
  pendingLedger?: unknown;
  pendingMaxAgeMs?: number;
  /** Run only these cases; the caller (an approved night plan) vouches that the others are current. */
  onlyCases?: string[];
  resume?: Report;
}
export interface EvidenceResult {
  kind: 'executed' | 'reused';
  report: Report;
  reportHash: string;
  evidenceFile: string;
  reason: string;
  performanceMeasuredNow: boolean;
}
export function reuseValid(
  report: Report,
  expected: {
    pack: Pack;
    profile: Profile | null;
    limits: Limits;
    registry?: Registry;
    identity?: RuntimeIdentity;
    environment?: ExecutionEnvironment;
  },
  maxAgeMs: number,
  now = Date.now(),
): boolean {
  try {
    validateReport(report);
  } catch {
    return false;
  }
  const age = now - Date.parse(report.finished);
  const cases = new Map(expected.pack.cases.map((c) => [c.id, c]));
  const manifestMatches =
    report.caseCount === expected.pack.cases.length &&
    report.results.length === expected.pack.cases.length * expected.limits.repeat &&
    report.results.every((r) => {
      const c = cases.get(r.id);
      return (
        !!c &&
        r.layer === c.layer &&
        r.split === c.split &&
        r.critical === c.critical &&
        hash(r.capabilities) === hash(c.capabilities) &&
        r.iteration >= 1 &&
        r.iteration <= expected.limits.repeat &&
        (!c.messages || r.fixtureHash === hash(c.messages))
      );
    });
  return (
    hash(report.environment ?? null) === hash(expected.environment ?? null) &&
    manifestMatches &&
    report.engineHash === engineIdentity() &&
    report.protocolVersion === '0.4.0' &&
    !report.diagnostics &&
    report.passed &&
    report.complete &&
    report.sourceStable &&
    report.usage.outputTokens !== null &&
    age >= 0 &&
    age <= maxAgeMs &&
    report.packHash === hash(expected.pack) &&
    report.profileHash === (expected.profile ? hash(evidenceProfile(expected.profile)) : null) &&
    hash(report.limits) === hash(expected.limits) &&
    report.registryHash === (expected.registry ? hash(expected.registry) : null) &&
    (!expected.profile || (!!expected.identity && hash(report.identity) === hash(expected.identity)))
  );
}
export async function executeWithEvidence(
  pack: Pack,
  profile: Profile | null,
  limits: Limits,
  options: EvidenceOptions,
): Promise<EvidenceResult> {
  validatePack(pack);
  if (pack.cases.some((c) => c.responseFormat !== undefined) && profile?.backend && profile.backend !== 'ollama')
    throw Error('Response format currently requires Ollama');
  if (profile) validateProfile(profile);
  validateLimits(limits);
  if (options.execute !== true) throw Error('Execution must be explicit');
  admitEnvironment(options.environment, options.scenarioConfirmed);
  if (options.captureFailures !== undefined) {
    if (options.forceFresh !== true) throw Error('Failure capture requires an explicit fresh run');
    failureDestination(options.captureFailures);
  }
  const executionEnvironment = options.environment ? structuredClone(options.environment) : undefined,
    environmentBefore = hash(executionEnvironment ?? null);
  for (const flag of ['allowModels', 'allowExpensive', 'telemetry', 'forceFresh'] as const)
    if (options[flag] !== undefined && typeof options[flag] !== 'boolean')
      throw Error('Execution flags must be booleans');
  if (
    options.sampleMs !== undefined &&
    (!Number.isSafeInteger(options.sampleMs) || options.sampleMs < 250 || options.sampleMs > 10000)
  )
    throw Error('Invalid telemetry interval');
  const selected = pack.cases.slice(0, limits.maxCases);
  const { onlyCases } = options;
  if (onlyCases !== undefined) {
    if (options.pendingLedger !== undefined) throw Error('Choose the cases by ledger or by list, not both');
    if (
      !Array.isArray(onlyCases) ||
      !onlyCases.length ||
      new Set(onlyCases).size !== onlyCases.length ||
      onlyCases.some((caseId) => !selected.some((c) => c.id === caseId))
    )
      throw Error('Unknown, duplicate or missing case in the list of cases to run');
  }
  const partial = options.pendingLedger !== undefined || onlyCases !== undefined;
  for (const c of selected) {
    if (!partial) {
      if (c.expensive && !options.allowExpensive) throw Error('Selected expensive case requires explicit opt-in');
      if (c.layer !== 'system' && !options.allowModels)
        throw Error('Selected model/agent case requires explicit opt-in');
    }
    if (c.runner) {
      const runner = options.registry?.runners[c.runner];
      if (!runner || !runner.layers.includes(c.layer)) throw Error('Selected runner not registered for layer');
      if (!partial && runner.allowModels && !options.allowModels) throw Error('Selected runner requires model opt-in');
    }
  }
  const directModel = !!profile && selected.some((c) => !c.runner && c.layer === 'model');
  if (selected.some((c) => !c.runner) && !profile) throw Error('Selected direct model cases need a profile');
  if (directModel && limits.outputTokens < profile!.maxOutputTokens)
    throw Error('Insufficient token budget for bounded generation');
  if (
    options.environmentKey !== undefined &&
    (typeof options.environmentKey !== 'string' || !options.environmentKey || options.environmentKey.length > 256)
  )
    throw Error('Invalid owner environment attestation');
  if (options.sourceKey !== undefined && !/^[a-f0-9]{64}$/.test(options.sourceKey))
    throw Error('Invalid source fingerprint');
  if (directModel && profile!.parallel !== 1) throw Error('Direct runtime executor is serial');
  const campaignStarted = new Date().toISOString();
  const controller = new AbortController(),
    cancel = () => controller.abort();
  process.on('SIGINT', cancel);
  process.on('SIGTERM', cancel);
  const deadline = Date.now() + limits.suiteMs,
    preflightDeadline = Math.min(deadline, Date.now() + limits.caseMs);
  const remaining = () => {
    if (controller.signal.aborted) throw Error('Campaign cancelled');
    const ms = preflightDeadline - Date.now();
    if (ms <= 0) throw Error('Campaign preflight deadline exhausted');
    return ms;
  };
  try {
    const output = evidenceDestination(options.output);
    const maxAge = options.maxAgeMs ?? 7 * 86400000;
    if (!Number.isSafeInteger(maxAge) || maxAge < 0 || maxAge > 30 * 86400000)
      throw Error('Evidence age must be 0–30 days');
    const hasRunner = pack.cases.some((c) => !!c.runner);
    if (hasRunner && (!options.sourceKey || !/^[a-f0-9]{64}$/.test(options.sourceKey)))
      throw Error('System/agent runner reuse requires a current source fingerprint');
    const directory = resolve(options.cacheDirectory);
    if (directory.split(/[\\/]/).includes('.git')) throw Error('Git metadata cannot be an evidence cache');
    if (existsSync(directory)) {
      const stat = lstatSync(directory);
      if (!stat.isDirectory() || stat.isSymbolicLink()) throw Error('Invalid evidence cache directory');
      if (process.platform !== 'win32' && ((stat.mode & 0o077) !== 0 || stat.uid !== process.getuid?.()))
        throw Error('Evidence cache must be private and owned by the current user');
    }
    let identity: RuntimeIdentity | undefined;
    if (directModel && profile) {
      const request = async (path: string, body?: unknown) =>
        boundedJSON(
          await (options.fetch ?? fetch)(new URL(path, profile.endpoint), {
            method: body ? 'POST' : 'GET',
            headers: body ? { 'content-type': 'application/json' } : undefined,
            body: body ? JSON.stringify(body) : undefined,
            redirect: 'error',
            signal: AbortSignal.any([controller.signal, AbortSignal.timeout(Math.max(1, Math.min(5000, remaining())))]),
          }),
          limits.maxBytes,
        );
      identity = await inspectRuntime(profile, request, {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(remaining())]),
      });
    }
    const pending =
      options.pendingLedger === undefined
        ? null
        : pendingCases([pack], options.pendingLedger, {
            profile,
            ...(options.pendingMaxAgeMs === undefined ? {} : { maxAgeMs: options.pendingMaxAgeMs }),
            ...(identity
              ? {
                  modelDigest: identity.modelDigest,
                  runtimeHash: runtimeHash({
                    identity,
                    runtime: {
                      provider: identity.provider,
                      node: process.version,
                      platform: process.platform,
                      arch: process.arch,
                    },
                  }),
                }
              : {}),
            scenarioHash: scenarioHash(executionEnvironment),
            ...(options.sourceKey === undefined ? {} : { sourceKey: options.sourceKey }),
          });
    const pendingIds = partial ? new Set(onlyCases ?? pending!.map((entry) => entry.case)) : null;
    const skipCurrent = pendingIds ? selected.filter((c) => !pendingIds.has(c.id)).map((c) => c.id) : [];
    const executing = pendingIds ? selected.filter((c) => pendingIds.has(c.id)) : selected;
    if (partial)
      for (const c of executing) {
        if (c.expensive && !options.allowExpensive) throw Error('Selected expensive case requires explicit opt-in');
        if (c.layer !== 'system' && !options.allowModels)
          throw Error('Selected model/agent case requires explicit opt-in');
        if (c.runner && options.registry?.runners[c.runner]?.allowModels && !options.allowModels)
          throw Error('Selected runner requires model opt-in');
      }
    const resume = options.resume;
    if (resume) {
      const cases = new Map(pack.cases.map((testCase) => [testCase.id, testCase]));
      const expectedRuntime = identity
        ? {
            provider: identity.provider,
            node: process.version,
            platform: process.platform,
            arch: process.arch,
          }
        : null;
      if (
        !resume.sourceStable ||
        resume.diagnostics ||
        resume.packHash !== hash(pack) ||
        resume.pack !== pack.id ||
        resume.packVersion !== pack.version ||
        resume.engineHash !== engineIdentity() ||
        resume.protocolVersion !== '0.4.0' ||
        resume.profileHash !== (profile ? hash(evidenceProfile(profile)) : null) ||
        hash(resume.limits) !== hash(limits) ||
        resume.registryHash !== (options.registry ? hash(options.registry) : null) ||
        hash(resume.environment ?? null) !== hash(executionEnvironment ?? null) ||
        (resume.sourceKey ?? null) !== (options.sourceKey ?? null) ||
        resume.caseCount !== pack.cases.length ||
        resume.results.some((result) => {
          const testCase = cases.get(result.id);
          return (
            !testCase ||
            result.layer !== testCase.layer ||
            result.split !== testCase.split ||
            result.critical !== testCase.critical ||
            hash(result.capabilities) !== hash(testCase.capabilities) ||
            (!!testCase.messages && result.fixtureHash !== hash(testCase.messages))
          );
        }) ||
        (identity !== undefined &&
          (hash(resume.identity ?? null) !== hash(identity) ||
            resume.modelDigest !== identity.modelDigest ||
            hash(resume.runtime) !== hash(expectedRuntime)))
      )
        throw Error('Resume report does not match the current source, pack or identity');
    }
    const serverBefore =
      directModel && profile
        ? await readServerProcess(new URL(profile.endpoint).port || '80', controller.signal, remaining())
        : null;
    const server = serverBefore === 'unread' ? null : serverBefore;
    remaining();
    if (hash(options.environment ?? null) !== environmentBefore) throw Error('Environment changed during preflight');
    const canReuse = !profile || directModel;
    const environment = canReuse
      ? (options.environmentKey ??
        (!profile || server
          ? hash({
              host: hostname(),
              platform: platform(),
              arch: arch(),
              memory: totalmem(),
              cpu: cpus()[0]?.model ?? 'unknown',
              server,
              node: process.version,
            })
          : null))
      : null;
    const key = hash({
      engineHash: engineIdentity(),
      protocol: '0.4.0',
      executionEnvironment: executionEnvironment ?? null,
      grader: 'exact-v1',
      pack,
      profile,
      limits,
      registry: options.registry ?? null,
      source: options.sourceKey ?? null,
      identity: identity ?? null,
      environment,
      telemetry: options.telemetry ?? false,
      sampleMs: options.sampleMs ?? 500,
    });
    if (!options.forceFresh && !partial && environment && existsSync(directory)) {
      const files = readdirSync(directory)
        .filter((n) => /^evidence-[a-f0-9-]+\.json$/.test(n))
        .sort()
        .reverse()
        .slice(0, 200);
      for (const file of files)
        try {
          remaining();
          const raw = readJSON(join(directory, file));
          if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
          const cached = raw as Record<string, unknown>;
          if (
            Object.keys(cached).some((k) => !['schemaVersion', 'key', 'reportHash', 'report'].includes(k)) ||
            cached.schemaVersion !== 1 ||
            cached.key !== key ||
            cached.reportHash !== hash(cached.report)
          )
            continue;
          const report = validateReport(cached.report);
          if (
            !reuseValid(
              report,
              { pack, profile, limits, registry: options.registry, identity, environment: executionEnvironment },
              maxAge,
            )
          )
            continue;
          // A reference is not a freshly executed report; preserve the original timestamp and timings.
          const result: EvidenceResult = {
            kind: 'reused',
            report,
            reportHash: hash(report),
            evidenceFile: join(directory, file),
            reason: 'Exact fresh passing evidence; no generation/test runner executed',
            performanceMeasuredNow: false,
          };
          writeEvidence(output, {
            schemaVersion: 1,
            kind: 'evidence-reference',
            reportHash: result.reportHash,
            evidenceFile: basename(result.evidenceFile),
            originalFinished: report.finished,
            performanceMeasuredNow: false,
            report,
          });
          return result;
        } catch {
          /* Malformed, missing, stale or incompatible evidence never authorizes a skip. */
        }
    }
    remaining();
    mkdirSync(dirname(output), { recursive: true, mode: 0o700 });
    const serverUnreadBefore: Report['serverUnread'] = serverBefore === 'unread' ? 'before' : resume?.serverUnread;
    const checkpoint = (report: Report) => {
      if (serverUnreadBefore && !report.serverUnread) report.serverUnread = serverUnreadBefore;
      const temporary = output + '.' + process.pid + '.checkpoint';
      writeFileSync(temporary, JSON.stringify(report, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
      renameSync(temporary, output);
    };
    const report = await run(pack, profile, limits, {
      ...options,
      skipCurrent,
      sourceKey: options.sourceKey,
      ...(resume
        ? {
            resumeResults: resume.results.filter((result) => result.status === 'passed' || result.status === 'failed'),
            resumedStarted: resume.started,
          }
        : {}),
      checkpoint,
      environment: executionEnvironment,
      deadline,
      signal: controller.signal,
    });
    // Preflight identity must survive actual execution before evidence enters the cache.
    report.started = resume?.started ?? campaignStarted;
    // Its own time limit: a run that ended at its deadline is still compared with the server it began on.
    const serverAfter = server && profile ? await readServerProcess(new URL(profile.endpoint).port || '80') : null;
    const serverChanged = !!server && serverAfter !== 'unread' && hash(server) !== hash(serverAfter);
    if (hash(options.environment ?? null) !== environmentBefore) {
      report.sourceStable = false;
      report.passed = false;
    }
    if (serverUnreadBefore) report.serverUnread = serverUnreadBefore;
    else if (serverAfter === 'unread') report.serverUnread = 'after';
    if (serverChanged) {
      report.sourceStable = false;
      report.passed = false;
    }
    if (identity && (!report.identity || hash(report.identity) !== hash(identity))) {
      report.sourceStable = false;
      report.passed = false;
    }
    report.finished = new Date().toISOString();
    checkpoint(report);
    if (
      report.passed &&
      report.complete &&
      report.results.every((result) => result.status === 'passed') &&
      environment &&
      !report.serverUnread &&
      !options.captureFailures
    ) {
      mkdirSync(directory, { recursive: true, mode: 0o700 });
      writeEvidence(join(directory, 'evidence-' + Date.parse(report.finished) + '-' + report.id + '.json'), {
        schemaVersion: 1,
        key,
        reportHash: hash(report),
        report,
      });
    }
    return {
      kind: 'executed',
      report,
      reportHash: hash(report),
      evidenceFile: output,
      reason: serverChanged
        ? 'The model server process changed during the run'
        : report.serverUnread
          ? serverUnreadNote(report.serverUnread)
          : options.forceFresh
            ? 'Explicit fresh run'
            : environment
              ? 'No valid matching evidence'
              : 'Daemon identity unavailable; automatic reuse disabled',
      performanceMeasuredNow: !!report.resources,
    };
  } finally {
    process.removeListener('SIGINT', cancel);
    process.removeListener('SIGTERM', cancel);
  }
}
export function readEvidence(path: string): Report {
  const input = readJSON(path);
  if (input && typeof input === 'object' && !Array.isArray(input) && Object.hasOwn(input, 'key')) {
    const value = input as Record<string, unknown>;
    if (
      Object.keys(value).some((k) => !['schemaVersion', 'key', 'reportHash', 'report'].includes(k)) ||
      value.schemaVersion !== 1 ||
      typeof value.key !== 'string' ||
      value.reportHash !== hash(value.report)
    )
      throw Error('Invalid cached evidence');
    return validateReport(value.report);
  }
  if (
    input &&
    typeof input === 'object' &&
    !Array.isArray(input) &&
    (input as Record<string, unknown>).kind === 'evidence-reference'
  ) {
    const value = input as Record<string, unknown>;
    if (value.reportHash !== hash(value.report) || value.performanceMeasuredNow !== false)
      throw Error('Invalid evidence reference');
    const report = validateReport(value.report);
    if (value.originalFinished !== report.finished) throw Error('Reference changes original timestamp');
    return report;
  }
  return validateReport(input);
}
export function defaultEvidenceDirectory(): string {
  return join(homedir(), '.cache', 'gauntlet-protocol', 'evidence');
}
