import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { endedOnTimeout, hash, readJSON, serverUnreadNote, validateReport, type Report, type Status } from './index.ts';
import {
  estimateDurationHistory,
  validateNightPlan,
  type DurationHistory,
  type NightPlan,
  type NightRuntimeKind,
  type NightStage,
  type NightWindow,
} from './night-plan.ts';

export interface NightRuntimeCheckResult {
  ok: boolean;
  reason?: string;
}

export interface NightRuntimeAdapter {
  checkReady(stage: NightStage): Promise<NightRuntimeCheckResult>;
  /** F-093: one short model call, asked only after a stage on the same server ended on a timeout; never past the window. */
  checkAnswers?(stage: NightStage, coldStartMs: number, windowLeftMs: number): Promise<NightRuntimeCheckResult>;
  unload(stage: NightStage): Promise<NightRuntimeCheckResult>;
}

export interface NightStageExecutionContext {
  stage: NightStage;
  plan: NightPlan;
  reportPath: string;
  firstCaseBudgetMs: number;
  judgeColdStartAllowanceMs: number;
  /** The time left in the window as the stage starts; the stage must end within it. */
  windowLeftMs: number;
}

export interface NightStageExecutionResult {
  exitCode: number;
  error?: string;
}

/** `measured`: the stage ran and graded cases, but some answers were wrong or missing. `failed`: it did not measure. */
export type NightStageStatus = 'passed' | 'measured' | 'failed' | 'skipped';

export type NightCaseCounts = Record<Status | 'current', number>;

export interface NightStageRecord {
  id: string;
  pack: string;
  packPath: string | null;
  profile: string;
  runtime: NightRuntimeKind;
  status: NightStageStatus;
  estimatedMinutes: number;
  actualMinutes: number;
  started: string | null;
  finished: string | null;
  reportPath: string | null;
  exitCode: number | null;
  unloaded: boolean;
  reason: string | null;
}

export interface NightRunRecord {
  schemaVersion: 1;
  planId: string;
  started: string;
  finished: string;
  window: NightWindow;
  consumerUnloaded: boolean;
  ledgerUntouched: true;
  stages: NightStageRecord[];
}

export interface NightSummaryStage {
  id: string;
  pack: string;
  profile: string;
  status: NightStageStatus;
  estimatedMinutes: number;
  actualMinutes: number;
  deltaMinutes: number;
  reportPath: string | null;
  /** Results per status; `current` cases were not planned because the ledger already covers them. */
  cases: NightCaseCounts | null;
  reason: string | null;
}

export interface NightRunSummary {
  schemaVersion: 1;
  planId: string;
  started: string;
  finished: string;
  window: NightWindow;
  ledgerUntouched: true;
  counts: {
    passed: number;
    measured: number;
    failed: number;
    skipped: number;
  };
  stages: NightSummaryStage[];
  ledgerCommands: string[];
  reports: Report[];
  durationHistory: DurationHistory;
}

const countCases = (report: Report): NightCaseCounts => {
  const counts: NightCaseCounts = { passed: 0, failed: 0, error: 0, 'not-run': 0, current: 0 };
  for (const r of report.results)
    counts[r.status === 'not-run' && r.reason === 'skipped-current' ? 'current' : r.status] += 1;
  return counts;
};

/** The reason not to start the stage when its pack file is no longer the planned one. */
function packChanged(stage: NightStage): string | null {
  if (!stage.packHash || !stage.packPath || !existsSync(stage.packPath)) return null;
  try {
    if (hash(readJSON(stage.packPath)) === stage.packHash) return null;
  } catch {
    // An unreadable pack is a changed one.
  }
  return `Pack ${stage.pack} changed since the plan; make a new plan`;
}

const formatClock = (ms: number): string => new Date(ms).toISOString().slice(11, 16);

const roundMinutes = (ms: number): number => Math.round((Math.max(0, ms) / 60000) * 100) / 100;

function loopbackUrl(endpoint: string, pathname: string): string {
  const u = new URL(endpoint);
  if (!['http:', 'https:'].includes(u.protocol) || !['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname))
    throw Error(`Refusing non-loopback runtime endpoint: ${endpoint}`);
  return `${u.origin}${pathname}`;
}

/** Status and unload calls answer at once on a healthy server. */
const CHECK_MS = 30000;
/** The short model call may first have to load the model; a longer cold-start allowance of the plan counts instead. */
const ANSWER_MS = 120000;

export function createDefaultRuntimeAdapter(
  options: {
    fetch?: typeof fetch;
    checkMs?: number;
    answerMs?: number;
    comfyPythonCheck?: () => Promise<NightRuntimeCheckResult> | NightRuntimeCheckResult;
  } = {},
): NightRuntimeAdapter {
  // A server that hangs must not hold the night: every call has a time limit.
  const within =
    (ms: number) =>
    (url: string, init: RequestInit = {}) =>
      (options.fetch ?? fetch)(url, { ...init, signal: AbortSignal.timeout(ms) });
  const fetcher = within(options.checkMs ?? CHECK_MS);
  return {
    async checkReady(stage: NightStage): Promise<NightRuntimeCheckResult> {
      try {
        if (stage.runtime === 'comfyui') {
          if (options.comfyPythonCheck) {
            const py = await options.comfyPythonCheck();
            if (!py.ok) return py;
          }
          const res = await fetcher(loopbackUrl(stage.endpoint, '/system_stats'));
          if (!res.ok) return { ok: false, reason: `ComfyUI /system_stats returned HTTP ${res.status}` };
          return { ok: true };
        }
        if (stage.runtime === 'ollama') {
          const res = await fetcher(loopbackUrl(stage.endpoint, '/api/tags'));
          if (!res.ok) return { ok: false, reason: `Ollama /api/tags returned HTTP ${res.status}` };
          return { ok: true };
        }
        const res = await fetcher(loopbackUrl(stage.endpoint, '/health'));
        if (!res.ok) return { ok: false, reason: `${stage.runtime} /health returned HTTP ${res.status}` };
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          reason: `${stage.runtime} start check failed: ${error instanceof Error ? error.message : String(error)}`,
        };
      }
    },
    async checkAnswers(stage: NightStage, coldStartMs: number, windowLeftMs: number): Promise<NightRuntimeCheckResult> {
      if (stage.runtime === 'comfyui') return { ok: true };
      const asking = within(Math.max(1, Math.min(Math.max(options.answerMs ?? ANSWER_MS, coldStartMs), windowLeftMs)));
      const ollama = stage.runtime === 'ollama';
      try {
        const res = await asking(loopbackUrl(stage.endpoint, ollama ? '/api/generate' : '/v1/chat/completions'), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            model: stage.model,
            stream: false,
            ...(ollama
              ? { prompt: 'Hi', keep_alive: 0, options: { num_predict: 1 } }
              : { messages: [{ role: 'user', content: 'Hi' }], max_tokens: 1 }),
          }),
        });
        await res.body?.cancel();
        if (!res.ok) return { ok: false, reason: `${stage.runtime} answered a short call with HTTP ${res.status}` };
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          reason: `${stage.runtime} did not answer a short call after a stage ended on a timeout: ${error instanceof Error ? error.message : String(error)}`,
        };
      }
    },
    async unload(stage: NightStage): Promise<NightRuntimeCheckResult> {
      try {
        if (stage.runtime === 'ollama') {
          const res = await fetcher(loopbackUrl(stage.endpoint, '/api/generate'), {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ model: stage.model, keep_alive: 0 }),
          });
          if (!res.ok) return { ok: false, reason: `Ollama unload returned HTTP ${res.status}` };
          return { ok: true };
        }
        if (stage.runtime === 'comfyui') {
          const res = await fetcher(loopbackUrl(stage.endpoint, '/free'), {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ unload_models: true, free_memory: true }),
          });
          if (!res.ok) return { ok: false, reason: `ComfyUI /free returned HTTP ${res.status}` };
          return { ok: true };
        }
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          reason: `${stage.runtime} unload failed: ${error instanceof Error ? error.message : String(error)}`,
        };
      }
    },
  };
}

export async function runNightPlan(
  planInput: unknown,
  options: {
    outDir: string;
    clock?: () => number;
    runtime?: NightRuntimeAdapter;
    consumerUnload?: () => Promise<void> | void;
    executeStage: (ctx: NightStageExecutionContext) => Promise<NightStageExecutionResult>;
  },
): Promise<NightRunRecord> {
  const plan = validateNightPlan(planInput);
  if (!plan.approved) throw Error('Night plan is not approved; set "approved": true before running');

  const outDir = resolve(options.outDir);
  mkdirSync(outDir, { recursive: true, mode: 0o700 });
  const clock = options.clock ?? Date.now;
  const runtime = options.runtime ?? createDefaultRuntimeAdapter();
  const windowEndMs = Date.parse(plan.window.end);
  const runStartedMs = clock();

  let consumerUnloaded = false;
  if (options.consumerUnload && plan.stages.length > 0) {
    await options.consumerUnload();
    consumerUnloaded = true;
  }

  const stageRecords: NightStageRecord[] = [];
  const completeIds = new Set<string>();
  let failedStageId: string | null = null;
  /** Servers whose last stage ended on a timeout; the next stage there needs an answer first. */
  const suspects = new Set<string>();

  /** The reason not to start a stage that would end after the window. */
  const pastWindow = (stage: NightStage): string | null => {
    const projectedEndMs = clock() + stage.estimate.totalMs;
    if (projectedEndMs <= windowEndMs) return null;
    return `End-time guard: projected end ${formatClock(projectedEndMs)} exceeds window end ${formatClock(windowEndMs)}`;
  };

  for (const stage of plan.stages) {
    if (failedStageId !== null) {
      stageRecords.push({
        id: stage.id,
        pack: stage.pack,
        packPath: stage.packPath,
        profile: stage.profile,
        runtime: stage.runtime,
        status: 'skipped',
        estimatedMinutes: stage.estimatedMinutes,
        actualMinutes: 0,
        started: null,
        finished: null,
        reportPath: null,
        exitCode: null,
        unloaded: false,
        reason: `Stopped after failed stage ${failedStageId}`,
      });
      continue;
    }

    const failedDep = stage.dependsOn.find((d) => !completeIds.has(d));
    if (failedDep) {
      stageRecords.push({
        id: stage.id,
        pack: stage.pack,
        packPath: stage.packPath,
        profile: stage.profile,
        runtime: stage.runtime,
        status: 'skipped',
        estimatedMinutes: stage.estimatedMinutes,
        actualMinutes: 0,
        started: null,
        finished: null,
        reportPath: null,
        exitCode: null,
        unloaded: false,
        reason: `Dependency ${failedDep} did not complete`,
      });
      continue;
    }

    const late = pastWindow(stage);
    if (late) {
      stageRecords.push({
        id: stage.id,
        pack: stage.pack,
        packPath: stage.packPath,
        profile: stage.profile,
        runtime: stage.runtime,
        status: 'skipped',
        estimatedMinutes: stage.estimatedMinutes,
        actualMinutes: 0,
        started: null,
        finished: null,
        reportPath: null,
        exitCode: null,
        unloaded: false,
        reason: late,
      });
      continue;
    }

    const changed = packChanged(stage);
    const server = URL.parse(stage.endpoint)?.origin;
    let ready: NightRuntimeCheckResult = changed
      ? { ok: false, reason: changed }
      : server
        ? await runtime.checkReady(stage)
        : { ok: false, reason: `The endpoint of profile ${stage.profile} is not a URL` };
    if (ready.ok) {
      if (suspects.has(server!) && runtime.checkAnswers)
        ready = await runtime.checkAnswers(stage, plan.coldStartAllowanceMs, windowEndMs - clock());
      // The checks took time of the window too.
      const lateNow = pastWindow(stage);
      if (lateNow) ready = { ok: false, reason: lateNow };
    }
    if (!ready.ok) {
      stageRecords.push({
        id: stage.id,
        pack: stage.pack,
        packPath: stage.packPath,
        profile: stage.profile,
        runtime: stage.runtime,
        status: 'skipped',
        estimatedMinutes: stage.estimatedMinutes,
        actualMinutes: 0,
        started: null,
        finished: null,
        reportPath: null,
        exitCode: null,
        unloaded: false,
        reason: ready.reason ?? `Runtime ${stage.runtime} start check failed`,
      });
      continue;
    }

    const stageStartMs = clock();
    const reportPath = join(outDir, `${stage.id}.report.json`);
    const firstCaseBudgetMs = plan.limits.caseMs + plan.coldStartAllowanceMs;
    let execResult: NightStageExecutionResult;
    let unloaded: boolean;

    try {
      execResult = await options.executeStage({
        stage,
        plan,
        reportPath,
        firstCaseBudgetMs,
        judgeColdStartAllowanceMs: plan.judgeColdStartAllowanceMs,
        windowLeftMs: windowEndMs - stageStartMs,
      });
    } catch (error) {
      execResult = {
        exitCode: 1,
        error: error instanceof Error ? error.message : String(error),
      };
    } finally {
      const unloadResult = await runtime.unload(stage);
      unloaded = unloadResult.ok;
    }

    const stageEndMs = clock();
    const hasReport = existsSync(reportPath);
    let report: Report | null = null;
    let reportError: string | null = null;
    if (hasReport) {
      try {
        report = validateReport(readJSON(reportPath));
      } catch (error) {
        reportError = error instanceof Error ? error.message : String(error);
      }
    }

    if (report && endedOnTimeout(report)) suspects.add(server!);
    else if (report) suspects.delete(server!);

    let status: NightStageStatus = 'failed';
    let reason: string | null = null;
    // B-019: only a stage that did not measure stops the night; wrong answers and timed-out cases are its result.
    if (execResult.error) reason = execResult.error;
    else if (!hasReport)
      reason = execResult.exitCode
        ? `Stage exited with code ${execResult.exitCode}`
        : 'Stage exited 0 without writing its report file';
    else if (!report) reason = `Invalid stage report: ${reportError ?? 'validation failed'}`;
    else if (!report.sourceStable) reason = 'The pack, profile, evaluator or model server changed during the stage';
    else if (execResult.exitCode && report.passed) reason = `Stage exited with code ${execResult.exitCode}`;
    if (reason !== null) failedStageId = stage.id;
    else if (report) {
      const cases = countCases(report);
      if (report.complete) completeIds.add(stage.id);
      else reason = 'Incomplete: some cases were not graded';
      if (report.passed) status = 'passed';
      else if (cases.passed + cases.failed > 0) status = 'measured';
      else reason = 'Incomplete: no case was graded';
    }
    if (report?.serverUnread) reason = [reason, serverUnreadNote(report.serverUnread)].filter(Boolean).join('; ');

    stageRecords.push({
      id: stage.id,
      pack: stage.pack,
      packPath: stage.packPath,
      profile: stage.profile,
      runtime: stage.runtime,
      status,
      estimatedMinutes: stage.estimatedMinutes,
      actualMinutes: roundMinutes(stageEndMs - stageStartMs),
      started: new Date(stageStartMs).toISOString(),
      finished: new Date(stageEndMs).toISOString(),
      reportPath: hasReport ? reportPath : null,
      exitCode: execResult.exitCode,
      unloaded,
      reason,
    });
  }

  const record: NightRunRecord = {
    schemaVersion: 1,
    planId: plan.id,
    started: new Date(runStartedMs).toISOString(),
    finished: new Date(clock()).toISOString(),
    window: plan.window,
    consumerUnloaded,
    ledgerUntouched: true,
    stages: stageRecords,
  };
  writeFileSync(join(outDir, 'night-run.json'), JSON.stringify(record, null, 2) + '\n', { mode: 0o600 });
  return record;
}

export function validateNightRunRecord(input: unknown): NightRunRecord {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('Invalid night run record');
  const v = input as Record<string, unknown>;
  if (
    v.schemaVersion !== 1 ||
    typeof v.planId !== 'string' ||
    typeof v.started !== 'string' ||
    typeof v.finished !== 'string' ||
    v.ledgerUntouched !== true ||
    !Array.isArray(v.stages)
  )
    throw Error('Invalid night run record');
  return v as unknown as NightRunRecord;
}

export function summarizeNightRun(runInput: unknown, options: { ledgerPath?: string } = {}): NightRunSummary {
  const runRecord = validateNightRunRecord(runInput);
  const ledgerPath = options.ledgerPath ?? 'ledger.json';
  const counts = { passed: 0, measured: 0, failed: 0, skipped: 0 };
  const stages: NightSummaryStage[] = [];
  const ledgerCommands: string[] = [];
  const reports: Report[] = [];

  for (const s of runRecord.stages) {
    counts[s.status] += 1;
    const deltaMinutes = Math.round((s.actualMinutes - s.estimatedMinutes) * 100) / 100;
    const summaryStage: NightSummaryStage = {
      id: s.id,
      pack: s.pack,
      profile: s.profile,
      status: s.status,
      estimatedMinutes: s.estimatedMinutes,
      actualMinutes: s.actualMinutes,
      deltaMinutes,
      reportPath: s.reportPath,
      cases: null,
      reason: s.reason,
    };
    stages.push(summaryStage);
    if (s.reportPath && existsSync(s.reportPath)) {
      try {
        const rep = validateReport(readJSON(s.reportPath));
        reports.push(rep);
        summaryStage.cases = countCases(rep);
        const packArg = s.packPath ?? `<path-to-${s.pack}.json>`;
        ledgerCommands.push(`gauntlet ledger --ledger=${ledgerPath} --report=${s.reportPath} --pack=${packArg}`);
      } catch {
        // Invalid reports are not eligible for ledger merge.
      }
    }
  }

  return {
    schemaVersion: 1,
    planId: runRecord.planId,
    started: runRecord.started,
    finished: runRecord.finished,
    window: runRecord.window,
    ledgerUntouched: true,
    counts,
    stages,
    ledgerCommands,
    reports,
    durationHistory: estimateDurationHistory(reports),
  };
}

const caseLabels: [keyof NightCaseCounts, string][] = [
  ['passed', 'passed'],
  ['failed', 'failed'],
  ['error', 'error'],
  ['not-run', 'not run'],
  ['current', 'already current'],
];

export function formatNightSummary(summary: NightRunSummary): string {
  const lines: string[] = [];
  lines.push(
    `Morning summary for ${summary.planId} (${summary.started} -> ${summary.finished}, window ${summary.window.spec})`,
  );
  const measured = summary.counts.measured
    ? `, ${summary.counts.measured} measured (some answers wrong or missing)`
    : '';
  lines.push(
    `Results: ${summary.counts.passed} passed, ${summary.counts.failed} failed, ${summary.counts.skipped} skipped${measured} | Ledger: untouched`,
  );
  lines.push('');
  lines.push('Stages:');
  for (const s of summary.stages) {
    const sign = s.deltaMinutes >= 0 ? '+' : '';
    const timing =
      s.status === 'skipped'
        ? `est ${s.estimatedMinutes}m`
        : `${s.actualMinutes}m vs est ${s.estimatedMinutes}m (${sign}${s.deltaMinutes}m)`;
    const tail = s.reason ? ` — ${s.reason}` : '';
    const parts = s.cases
      ? caseLabels.flatMap(([key, label]) => (s.cases![key] ? [`${s.cases![key]} ${label}`] : []))
      : [];
    const cases = parts.length ? ` (cases: ${parts.join(', ')})` : '';
    lines.push(`  - [${s.status}] ${s.id}: ${timing}${cases}${tail}`);
  }
  const failed = summary.reports.flatMap((r) =>
    r.results.filter((x) => x.status === 'failed').map((x) => `  - ${r.pack} ${x.id}: ${x.reason ?? 'no reason'}`),
  );
  if (failed.length) lines.push('', 'Failed cases:', ...failed);
  if (summary.ledgerCommands.length) {
    lines.push('');
    lines.push('Merge reviewed reports into the ledger:');
    for (const cmd of summary.ledgerCommands) lines.push(`  ${cmd}`);
  } else {
    lines.push('');
    lines.push('No stage reports ready to merge.');
  }
  return lines.join('\n');
}
