import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { readJSON, validateReport, type Report } from './index.ts';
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
  unload(stage: NightStage): Promise<NightRuntimeCheckResult>;
}

export interface NightStageExecutionContext {
  stage: NightStage;
  plan: NightPlan;
  reportPath: string;
  firstCaseBudgetMs: number;
  judgeColdStartAllowanceMs: number;
}

export interface NightStageExecutionResult {
  exitCode: number;
  error?: string;
}

export type NightStageStatus = 'passed' | 'failed' | 'skipped';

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
    failed: number;
    skipped: number;
  };
  stages: NightSummaryStage[];
  ledgerCommands: string[];
  reports: Report[];
  durationHistory: DurationHistory;
}

const formatClock = (ms: number): string => new Date(ms).toISOString().slice(11, 16);

const roundMinutes = (ms: number): number => Math.round((Math.max(0, ms) / 60000) * 100) / 100;

function loopbackUrl(endpoint: string, pathname: string): string {
  const u = new URL(endpoint);
  if (!['http:', 'https:'].includes(u.protocol) || !['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname))
    throw Error(`Refusing non-loopback runtime endpoint: ${endpoint}`);
  return `${u.origin}${pathname}`;
}

export function createDefaultRuntimeAdapter(
  options: {
    fetch?: typeof fetch;
    comfyPythonCheck?: () => Promise<NightRuntimeCheckResult> | NightRuntimeCheckResult;
  } = {},
): NightRuntimeAdapter {
  const fetcher = options.fetch ?? fetch;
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
  const passedIds = new Set<string>();
  let failedStageId: string | null = null;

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

    const failedDep = stage.dependsOn.find((d) => !passedIds.has(d));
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

    const nowMs = clock();
    const projectedEndMs = nowMs + stage.estimate.totalMs;
    if (projectedEndMs > windowEndMs) {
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
        reason: `End-time guard: projected end ${formatClock(projectedEndMs)} exceeds window end ${formatClock(windowEndMs)}`,
      });
      continue;
    }

    const ready = await runtime.checkReady(stage);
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
    let reportValid = false;
    let reportPassed = false;
    let reportError: string | null = null;
    if (hasReport) {
      try {
        const parsed = validateReport(readJSON(reportPath));
        reportValid = true;
        reportPassed = parsed.passed;
      } catch (error) {
        reportError = error instanceof Error ? error.message : String(error);
      }
    }

    const ok = execResult.exitCode === 0 && reportValid && reportPassed;
    let failureReason: string | null = null;
    if (!ok) {
      if (execResult.error) failureReason = execResult.error;
      else if (execResult.exitCode !== 0) failureReason = `Stage exited with code ${execResult.exitCode}`;
      else if (!hasReport) failureReason = 'Stage exited 0 without writing its report file';
      else if (!reportValid) failureReason = `Invalid stage report: ${reportError ?? 'validation failed'}`;
      else failureReason = 'Stage report recorded failed or incomplete cases';
      failedStageId = stage.id;
    } else {
      passedIds.add(stage.id);
    }

    stageRecords.push({
      id: stage.id,
      pack: stage.pack,
      packPath: stage.packPath,
      profile: stage.profile,
      runtime: stage.runtime,
      status: ok ? 'passed' : 'failed',
      estimatedMinutes: stage.estimatedMinutes,
      actualMinutes: roundMinutes(stageEndMs - stageStartMs),
      started: new Date(stageStartMs).toISOString(),
      finished: new Date(stageEndMs).toISOString(),
      reportPath: hasReport ? reportPath : null,
      exitCode: execResult.exitCode,
      unloaded,
      reason: failureReason,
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
  const counts = { passed: 0, failed: 0, skipped: 0 };
  const stages: NightSummaryStage[] = [];
  const ledgerCommands: string[] = [];
  const reports: Report[] = [];

  for (const s of runRecord.stages) {
    counts[s.status] += 1;
    const deltaMinutes = Math.round((s.actualMinutes - s.estimatedMinutes) * 100) / 100;
    stages.push({
      id: s.id,
      pack: s.pack,
      profile: s.profile,
      status: s.status,
      estimatedMinutes: s.estimatedMinutes,
      actualMinutes: s.actualMinutes,
      deltaMinutes,
      reportPath: s.reportPath,
      reason: s.reason,
    });
    if (s.reportPath && existsSync(s.reportPath)) {
      try {
        const rep = validateReport(readJSON(s.reportPath));
        reports.push(rep);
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

export function formatNightSummary(summary: NightRunSummary): string {
  const lines: string[] = [];
  lines.push(
    `Morning summary for ${summary.planId} (${summary.started} -> ${summary.finished}, window ${summary.window.spec})`,
  );
  lines.push(
    `Results: ${summary.counts.passed} passed, ${summary.counts.failed} failed, ${summary.counts.skipped} skipped | Ledger: untouched`,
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
    lines.push(`  - [${s.status}] ${s.id}: ${timing}${tail}`);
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
