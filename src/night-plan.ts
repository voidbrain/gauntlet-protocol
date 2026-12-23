import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  defaults,
  evidenceProfile,
  hash,
  readJSON,
  validateLimits,
  validatePack,
  validateProfile,
  type Limits,
  type Pack,
  type Profile,
  type Report,
} from './index.ts';
import { emptyLedger, pendingCases, validateLedger, type IntendedIdentity, type Ledger } from './ledger.ts';

export type NightRuntimeKind = 'ollama' | 'comfyui' | 'llama.cpp' | 'mlx-lm';

export type EstimateBasis = 'measured' | 'partial-history' | 'default' | 'digest-changed-default';

export interface StageDurationObservation {
  pack: string;
  profile: string;
  profileHash: string | null;
  modelDigest: string | null;
  finished: string;
  caseDurations: Record<string, number[]>;
  loadMs: number[];
  coldDurationsMs: number[];
  warmDurationsMs: number[];
}

export interface DurationHistory {
  schemaVersion: 1;
  observations: StageDurationObservation[];
}

export interface StageDurationEstimate {
  basis: EstimateBasis;
  measured: boolean;
  medianCaseMs: number;
  cases: number;
  repeats: number;
  loadMs: number;
  coldStartMs: number;
  totalMs: number;
  estimatedMinutes: number;
  observedCases: number;
  totalCases: number;
  discountedReports: number;
}

export interface NightPriorityPair {
  pack: string;
  profile: string;
  dependsOn?: string[];
}

export interface NightPriorities {
  schemaVersion: 1;
  packs?: string[];
  profiles?: string[];
  areas?: string[];
  pairs?: NightPriorityPair[];
}

export interface NightCandidate {
  id: string;
  pack: Pack;
  packPath?: string;
  profile: Profile;
  profilePath?: string;
  pendingCases: string[];
  reasons: string[];
  dependsOn: string[];
  priorityRank: number | null;
}

export interface NightCandidateSelection {
  candidates: NightCandidate[];
  unknownPacks: string[];
  unknownProfiles: string[];
  warnings: string[];
}

export interface NightStage {
  id: string;
  pack: string;
  packPath: string | null;
  /** The pack as planned; a stage whose file differs at run time is skipped. Absent in older plans. */
  packHash?: string;
  profile: string;
  profilePath: string | null;
  runtime: NightRuntimeKind;
  model: string;
  endpoint: string;
  dependsOn: string[];
  reason: string;
  pendingCases: string[];
  estimatedMinutes: number;
  estimate: StageDurationEstimate;
  plannedStart: string;
  plannedEnd: string;
}

export interface NightSkippedStage {
  id: string;
  pack: string;
  profile: string;
  estimatedMinutes: number;
  basis: EstimateBasis;
  reason: string;
}

export interface NightWindow {
  spec: string;
  start: string;
  end: string;
}

export interface NightPlan {
  schemaVersion: 1;
  id: string;
  created: string;
  approved: boolean;
  ledgerUntouched: true;
  window: NightWindow;
  limitsPath: string | null;
  limits: Limits;
  unloadGapMinutes: number;
  coldStartAllowanceMs: number;
  judgeColdStartAllowanceMs: number;
  stages: NightStage[];
  skipped: NightSkippedStage[];
  warnings: string[];
  unknownPacks: string[];
}

export interface PreflightIssue {
  kind: 'pack' | 'profile' | 'limits' | 'priorities' | 'ledger' | 'report';
  path: string;
  message: string;
  fix: string;
}

export interface PreflightResult {
  ok: boolean;
  issues: PreflightIssue[];
  packs: Array<{ path: string; value: Pack }>;
  profiles: Array<{ path: string; value: Profile }>;
  limits: Limits | null;
  priorities: NightPriorities | null;
  ledger: Ledger | { schemaVersion: 1; entries: Ledger['entries'] };
  reports: Report[];
}

const DEFAULT_CASE_MS = 30000;
const DEFAULT_LOAD_MS = 10000;
const DEFAULT_COLD_START_MS = 15000;
const DEFAULT_JUDGE_COLD_START_MS = 10000;
const DEFAULT_UNLOAD_GAP_MINUTES = 2;

const bareDigest = (digest: string | null | undefined): string | null =>
  typeof digest === 'string' && digest.length > 0 ? digest.replace(/^sha256:/, '') : null;

const median = (values: number[]): number | null => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
};

const asRecord = (value: unknown, label: string): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error(`Invalid ${label}: expected object`);
  return value as Record<string, unknown>;
};

export function stageId(packId: string, profileId: string): string {
  return `${packId}__${profileId}`;
}

export function inferStageRuntime(profile: Profile): NightRuntimeKind {
  if (profile.backend === 'ollama' || profile.backend === 'llama.cpp' || profile.backend === 'mlx-lm')
    return profile.backend;
  if (profile.cache.toLowerCase().includes('comfyui')) return 'comfyui';
  try {
    if (new URL(profile.endpoint).port === '8188') return 'comfyui';
  } catch {
    // Endpoint already validated by validateProfile.
  }
  return 'ollama';
}

export function estimateDurationHistory(reports: Report[]): DurationHistory {
  const observations: StageDurationObservation[] = [];
  for (const report of reports) {
    if (!report || !Array.isArray(report.results) || !report.profile) continue;
    const caseDurations: Record<string, number[]> = {};
    const loadMs: number[] = [];
    const coldDurationsMs: number[] = [];
    const warmDurationsMs: number[] = [];
    for (const r of report.results) {
      if (typeof r.durationMs !== 'number' || !Number.isFinite(r.durationMs) || r.durationMs < 0) continue;
      if (r.status === 'not-run') continue;
      (caseDurations[r.id] ??= []).push(r.durationMs);
      if (r.performance) {
        if (
          typeof r.performance.loadMs === 'number' &&
          Number.isFinite(r.performance.loadMs) &&
          r.performance.loadMs > 0
        )
          loadMs.push(r.performance.loadMs);
        if (r.performance.phase === 'cold-model') coldDurationsMs.push(r.durationMs);
        else if (r.performance.phase === 'warm-model') warmDurationsMs.push(r.durationMs);
      }
    }
    observations.push({
      pack: report.pack,
      profile: report.profile.id,
      profileHash: report.profileHash ?? hash(evidenceProfile(report.profile)),
      modelDigest: report.modelDigest,
      finished: report.finished,
      caseDurations,
      loadMs,
      coldDurationsMs,
      warmDurationsMs,
    });
  }
  return { schemaVersion: 1, observations };
}

export function estimateStageDuration(input: {
  pack: Pack;
  profile: Profile;
  limits: Limits;
  history: DurationHistory;
  modelDigest?: string | null;
  pendingCaseIds?: string[];
  defaultCaseMs?: number;
  defaultLoadMs?: number;
  defaultColdStartMs?: number;
}): StageDurationEstimate {
  const pack = validatePack(input.pack);
  const profile = validateProfile(input.profile);
  const limits = validateLimits(input.limits);
  const defaultCaseMs = input.defaultCaseMs ?? DEFAULT_CASE_MS;
  const defaultLoadMs = input.defaultLoadMs ?? DEFAULT_LOAD_MS;
  const defaultColdStartMs = input.defaultColdStartMs ?? DEFAULT_COLD_START_MS;
  const totalCases = pack.cases.length;
  const selectedCases = Math.min(input.pendingCaseIds ? input.pendingCaseIds.length : totalCases, limits.maxCases);
  const repeats = limits.repeat;
  const profileHash = hash(evidenceProfile(profile));
  const wantedDigest = bareDigest(input.modelDigest);

  const candidates = input.history.observations.filter(
    (o) =>
      o.pack === pack.id && (o.profile === profile.id || (o.profileHash !== null && o.profileHash === profileHash)),
  );

  const matching: StageDurationObservation[] = [];
  let discountedReports = 0;
  for (const obs of candidates) {
    if (wantedDigest !== null) {
      const obsDigest = bareDigest(obs.modelDigest);
      if (obsDigest !== wantedDigest) {
        discountedReports += 1;
        continue;
      }
    }
    matching.push(obs);
  }

  const packCaseIds = new Set(pack.cases.map((c) => c.id));
  const perCaseMedians: number[] = [];
  const observedCaseIds = new Set<string>();
  const allDurations: number[] = [];
  const loadSamples: number[] = [];
  const coldSamples: number[] = [];
  const warmSamples: number[] = [];

  for (const obs of matching) {
    loadSamples.push(...obs.loadMs);
    coldSamples.push(...obs.coldDurationsMs);
    warmSamples.push(...obs.warmDurationsMs);
    for (const [caseId, durations] of Object.entries(obs.caseDurations)) {
      if (!packCaseIds.has(caseId) || !durations.length) continue;
      observedCaseIds.add(caseId);
      allDurations.push(...durations);
    }
  }
  for (const caseId of observedCaseIds) {
    const vals: number[] = [];
    for (const obs of matching) if (obs.caseDurations[caseId]) vals.push(...obs.caseDurations[caseId]!);
    const m = median(vals);
    if (m !== null) perCaseMedians.push(m);
  }

  if (!perCaseMedians.length) {
    const basis: EstimateBasis = discountedReports > 0 ? 'digest-changed-default' : 'default';
    const totalMs = Math.round(defaultCaseMs * selectedCases * repeats + defaultLoadMs + defaultColdStartMs);
    return {
      basis,
      measured: false,
      medianCaseMs: defaultCaseMs,
      cases: selectedCases,
      repeats,
      loadMs: defaultLoadMs,
      coldStartMs: defaultColdStartMs,
      totalMs,
      estimatedMinutes: Math.round((totalMs / 60000) * 100) / 100,
      observedCases: 0,
      totalCases,
      discountedReports,
    };
  }

  const medianCaseMs = Math.round(median(allDurations) ?? defaultCaseMs);
  const loadMs = Math.round(median(loadSamples) ?? defaultLoadMs);
  const coldMed = median(coldSamples);
  const warmMed = median(warmSamples);
  const coldStartMs =
    coldMed !== null && warmMed !== null ? Math.max(0, Math.round(coldMed - warmMed)) : defaultColdStartMs;
  const basis: EstimateBasis = observedCaseIds.size >= totalCases ? 'measured' : 'partial-history';
  const totalMs = Math.round(medianCaseMs * selectedCases * repeats + loadMs + coldStartMs);
  return {
    basis,
    measured: true,
    medianCaseMs,
    cases: selectedCases,
    repeats,
    loadMs,
    coldStartMs,
    totalMs,
    estimatedMinutes: Math.round((totalMs / 60000) * 100) / 100,
    observedCases: observedCaseIds.size,
    totalCases,
    discountedReports,
  };
}

export function validateNightPriorities(input: unknown): NightPriorities {
  const v = asRecord(input, 'night priorities');
  const allowed = ['schemaVersion', 'packs', 'profiles', 'areas', 'pairs'];
  for (const key of Object.keys(v)) if (!allowed.includes(key)) throw Error(`Unknown priority field: ${key}`);
  if (v.schemaVersion !== 1) throw Error('Invalid priority schemaVersion: expected 1');
  const checkStringList = (key: string) => {
    const val = v[key];
    if (val === undefined) return;
    if (!Array.isArray(val) || val.some((x) => typeof x !== 'string' || !x.trim()))
      throw Error(`Invalid priority ${key}: expected non-empty string list`);
  };
  checkStringList('packs');
  checkStringList('profiles');
  checkStringList('areas');
  if (v.pairs !== undefined) {
    if (!Array.isArray(v.pairs)) throw Error('Invalid priority pairs: expected array');
    for (const item of v.pairs) {
      const p = asRecord(item, 'priority pair');
      for (const key of Object.keys(p))
        if (!['pack', 'profile', 'dependsOn'].includes(key)) throw Error(`Unknown priority pair field: ${key}`);
      if (typeof p.pack !== 'string' || !p.pack.trim() || typeof p.profile !== 'string' || !p.profile.trim())
        throw Error('Invalid priority pair: pack and profile must be non-empty strings');
      if (
        p.dependsOn !== undefined &&
        (!Array.isArray(p.dependsOn) || p.dependsOn.some((d) => typeof d !== 'string' || !d.trim()))
      )
        throw Error('Invalid priority pair dependsOn: expected string array');
    }
  }
  return v as unknown as NightPriorities;
}

export function selectNightCandidates(
  packInputs: Pack[],
  profileInputs: Profile[],
  ledgerInput: Ledger | { schemaVersion: 1; entries: Ledger['entries'] },
  options: {
    priorities?: NightPriorities;
    maxAgeDays?: number;
    now?: number;
    packPaths?: Map<string, string>;
    profilePaths?: Map<string, string>;
  } & IntendedIdentity = {},
): NightCandidateSelection {
  const packs = packInputs.map((p) => validatePack(p));
  const profiles = profileInputs.map((p) => validateProfile(p));
  const ledger = validateLedger(ledgerInput);
  const priorities = options.priorities ? validateNightPriorities(options.priorities) : undefined;
  const packIds = new Set(packs.map((p) => p.id));
  const profileIds = new Set(profiles.map((p) => p.id));

  const unknownPacksSet = new Set<string>();
  const unknownProfilesSet = new Set<string>();
  const warnings: string[] = [];

  if (priorities) {
    for (const packId of priorities.packs ?? [])
      if (!packIds.has(packId)) {
        unknownPacksSet.add(packId);
        warnings.push(`Unknown pack in priorities: ${packId}`);
      }
    for (const profileId of priorities.profiles ?? [])
      if (!profileIds.has(profileId)) {
        unknownProfilesSet.add(profileId);
        warnings.push(`Unknown profile in priorities: ${profileId}`);
      }
    for (const pair of priorities.pairs ?? []) {
      if (!packIds.has(pair.pack)) {
        unknownPacksSet.add(pair.pack);
        warnings.push(`Unknown pack in priority pair: ${pair.pack}`);
      }
      if (!profileIds.has(pair.profile)) {
        unknownProfilesSet.add(pair.profile);
        warnings.push(`Unknown profile in priority pair: ${pair.profile}`);
      }
    }
  }

  const pairRank = new Map<string, number>();
  const pairDeps = new Map<string, string[]>();
  (priorities?.pairs ?? []).forEach((pair, idx) => {
    const key = stageId(pair.pack, pair.profile);
    if (!pairRank.has(key)) pairRank.set(key, idx);
    if (pair.dependsOn?.length) pairDeps.set(key, [...pair.dependsOn]);
  });
  const packRank = new Map<string, number>();
  (priorities?.packs ?? []).forEach((p, idx) => {
    if (!packRank.has(p)) packRank.set(p, idx);
  });
  const profileRank = new Map<string, number>();
  (priorities?.profiles ?? []).forEach((p, idx) => {
    if (!profileRank.has(p)) profileRank.set(p, idx);
  });
  const areaRank = new Map<string, number>();
  (priorities?.areas ?? []).forEach((a, idx) => {
    if (!areaRank.has(a)) areaRank.set(a, idx);
  });

  const maxAgeMs = options.maxAgeDays !== undefined ? options.maxAgeDays * 86400000 : undefined;
  const candidates: NightCandidate[] = [];

  for (const profile of profiles) {
    const pending = pendingCases(packs, ledger, {
      profile,
      ...(maxAgeMs !== undefined ? { maxAgeMs } : {}),
      ...(options.now !== undefined ? { now: options.now } : {}),
      ...(options.modelDigest !== undefined ? { modelDigest: options.modelDigest } : {}),
      ...(options.runtimeHash !== undefined ? { runtimeHash: options.runtimeHash } : {}),
      ...(options.scenarioHash !== undefined ? { scenarioHash: options.scenarioHash } : {}),
      ...(options.sourceKey !== undefined ? { sourceKey: options.sourceKey } : {}),
    });
    const byPack = new Map<string, { cases: string[]; reasons: Set<string> }>();
    for (const item of pending) {
      const bucket = byPack.get(item.pack) ?? { cases: [], reasons: new Set<string>() };
      bucket.cases.push(item.case);
      bucket.reasons.add(item.reason);
      byPack.set(item.pack, bucket);
    }
    for (const pack of packs) {
      const bucket = byPack.get(pack.id);
      if (!bucket || !bucket.cases.length) continue;
      const id = stageId(pack.id, profile.id);
      const explicitPair = pairRank.get(id);
      const explicitPack = packRank.get(pack.id);
      candidates.push({
        id,
        pack,
        packPath: options.packPaths?.get(pack.id),
        profile,
        profilePath: options.profilePaths?.get(profile.id),
        pendingCases: bucket.cases,
        reasons: [...bucket.reasons],
        dependsOn: pairDeps.get(id) ?? [],
        priorityRank:
          explicitPair !== undefined ? explicitPair + 1 : explicitPack !== undefined ? explicitPack + 1 : null,
      });
    }
  }

  const bestAreaRank = (pack: Pack): number => {
    let best = Number.POSITIVE_INFINITY;
    for (const c of pack.cases) {
      if (c.area && areaRank.has(c.area)) best = Math.min(best, areaRank.get(c.area)!);
    }
    return best;
  };

  candidates.sort((a, b) => {
    const aPair = pairRank.get(a.id) ?? Number.POSITIVE_INFINITY;
    const bPair = pairRank.get(b.id) ?? Number.POSITIVE_INFINITY;
    if (aPair !== bPair) return aPair - bPair;

    const aPack = packRank.get(a.pack.id) ?? Number.POSITIVE_INFINITY;
    const bPack = packRank.get(b.pack.id) ?? Number.POSITIVE_INFINITY;
    if (aPack !== bPack) return aPack - bPack;

    const aArea = bestAreaRank(a.pack);
    const bArea = bestAreaRank(b.pack);
    if (aArea !== bArea) return aArea - bArea;

    const aProf = profileRank.get(a.profile.id) ?? Number.POSITIVE_INFINITY;
    const bProf = profileRank.get(b.profile.id) ?? Number.POSITIVE_INFINITY;
    if (aProf !== bProf) return aProf - bProf;

    return a.id.localeCompare(b.id);
  });

  return {
    candidates,
    unknownPacks: [...unknownPacksSet],
    unknownProfiles: [...unknownProfilesSet],
    warnings,
  };
}

export function parseNightWindow(
  spec: string,
  nowMs: number,
  windowDate?: string,
): { spec: string; startMs: number; endMs: number } {
  const match = /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/.exec(spec.trim());
  if (!match) throw Error(`Invalid window "${spec}": expected HH:MM-HH:MM (for example 01:00-07:00)`);
  const [, sh, sm, eh, em] = match;
  const startMinutes = Number(sh) * 60 + Number(sm);
  const endMinutes = Number(eh) * 60 + Number(em);
  if (startMinutes === endMinutes) throw Error(`Invalid window "${spec}": start and end cannot be equal`);

  let baseDateStr: string;
  if (windowDate !== undefined) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(windowDate)) throw Error(`Invalid windowDate "${windowDate}": expected YYYY-MM-DD`);
    baseDateStr = windowDate;
  } else {
    baseDateStr = new Date(nowMs).toISOString().slice(0, 10);
  }
  const dayStartMs = Date.parse(`${baseDateStr}T00:00:00.000Z`);
  let startMs = dayStartMs + startMinutes * 60000;
  let endMs = dayStartMs + endMinutes * 60000;
  if (endMs <= startMs) endMs += 86400000;

  // When no explicit date is pinned and today's window has already finished, schedule for the upcoming night.
  if (windowDate === undefined && nowMs >= endMs) {
    startMs += 86400000;
    endMs += 86400000;
  }
  return { spec: spec.trim(), startMs, endMs };
}

const formatClock = (ms: number): string => new Date(ms).toISOString().slice(11, 16);

function orderByDependencies(candidates: NightCandidate[]): NightCandidate[] {
  const byId = new Map(candidates.map((c) => [c.id, c]));
  const visited = new Set<string>();
  const visiting = new Set<string>();
  const ordered: NightCandidate[] = [];

  const visit = (c: NightCandidate) => {
    if (visited.has(c.id)) return;
    if (visiting.has(c.id)) throw Error(`Circular stage dependency involving ${c.id}`);
    visiting.add(c.id);
    for (const depId of c.dependsOn) {
      const dep = byId.get(depId);
      if (dep) visit(dep);
    }
    visiting.delete(c.id);
    visited.add(c.id);
    ordered.push(c);
  };

  for (const c of candidates) visit(c);
  return ordered;
}

export function buildNightPlan(
  input: {
    packs: Pack[];
    profiles: Profile[];
    ledger: Ledger | { schemaVersion: 1; entries: Ledger['entries'] };
    limits?: Limits;
    limitsPath?: string | null;
    reports?: Report[];
    history?: DurationHistory;
    priorities?: NightPriorities;
    window?: string;
    windowDate?: string;
    maxAgeDays?: number;
    now?: number;
    unloadGapMinutes?: number;
    defaultCaseMs?: number;
    defaultLoadMs?: number;
    defaultColdStartMs?: number;
    coldStartAllowanceMs?: number;
    judgeColdStartAllowanceMs?: number;
    packPaths?: Map<string, string>;
    profilePaths?: Map<string, string>;
  } & IntendedIdentity,
): NightPlan {
  const nowMs = input.now ?? Date.now();
  const limits = validateLimits(input.limits ?? defaults);
  const unloadGapMinutes = input.unloadGapMinutes ?? DEFAULT_UNLOAD_GAP_MINUTES;
  if (!Number.isFinite(unloadGapMinutes) || unloadGapMinutes < 0 || unloadGapMinutes > 60)
    throw Error('Invalid unloadGapMinutes: expected 0..60');

  const window = parseNightWindow(input.window ?? '01:00-07:00', nowMs, input.windowDate);
  const history = input.history ?? estimateDurationHistory(input.reports ?? []);
  const selection = selectNightCandidates(input.packs, input.profiles, input.ledger, {
    priorities: input.priorities,
    maxAgeDays: input.maxAgeDays,
    now: nowMs,
    packPaths: input.packPaths,
    profilePaths: input.profilePaths,
    modelDigest: input.modelDigest,
    runtimeHash: input.runtimeHash,
    scenarioHash: input.scenarioHash,
    sourceKey: input.sourceKey,
  });

  const ordered = orderByDependencies(selection.candidates);
  const stages: NightStage[] = [];
  const skipped: NightSkippedStage[] = [];
  const scheduledIds = new Set<string>();
  const windowPast = nowMs >= window.endMs;
  let cursorMs = Math.max(window.startMs, nowMs);

  for (const candidate of ordered) {
    const planned = candidate.pendingCases.slice(0, limits.maxCases);
    const estimate = estimateStageDuration({
      pack: candidate.pack,
      profile: candidate.profile,
      limits,
      history,
      modelDigest: input.modelDigest,
      pendingCaseIds: planned,
      defaultCaseMs: input.defaultCaseMs,
      defaultLoadMs: input.defaultLoadMs,
      defaultColdStartMs: input.defaultColdStartMs,
    });

    if (windowPast) {
      skipped.push({
        id: candidate.id,
        pack: candidate.pack.id,
        profile: candidate.profile.id,
        estimatedMinutes: estimate.estimatedMinutes,
        basis: estimate.basis,
        reason: `Window ${window.spec} already ended at ${formatClock(window.endMs)}`,
      });
      continue;
    }

    const missingDep = candidate.dependsOn.find((depId) => !scheduledIds.has(depId));
    if (missingDep) {
      skipped.push({
        id: candidate.id,
        pack: candidate.pack.id,
        profile: candidate.profile.id,
        estimatedMinutes: estimate.estimatedMinutes,
        basis: estimate.basis,
        reason: `Dependency ${missingDep} was skipped or not scheduled`,
      });
      continue;
    }

    const startMs = stages.length === 0 ? cursorMs : cursorMs + unloadGapMinutes * 60000;
    const endMs = startMs + estimate.totalMs;
    if (endMs > window.endMs) {
      skipped.push({
        id: candidate.id,
        pack: candidate.pack.id,
        profile: candidate.profile.id,
        estimatedMinutes: estimate.estimatedMinutes,
        basis: estimate.basis,
        reason: `Estimated end ${formatClock(endMs)} exceeds window end ${formatClock(window.endMs)}`,
      });
      continue;
    }

    const prioritySuffix = candidate.priorityRank !== null ? ` (priority #${candidate.priorityRank})` : '';
    stages.push({
      id: candidate.id,
      pack: candidate.pack.id,
      packPath: candidate.packPath ?? null,
      packHash: hash(candidate.pack),
      profile: candidate.profile.id,
      profilePath: candidate.profilePath ?? null,
      runtime: inferStageRuntime(candidate.profile),
      model: candidate.profile.model,
      endpoint: candidate.profile.endpoint,
      dependsOn: candidate.dependsOn,
      reason: `${planned.length < candidate.pendingCases.length ? `${planned.length} of ` : ''}${candidate.pendingCases.length} pending case(s): ${candidate.reasons.join(', ')}${prioritySuffix}`,
      pendingCases: planned,
      estimatedMinutes: estimate.estimatedMinutes,
      estimate,
      plannedStart: new Date(startMs).toISOString(),
      plannedEnd: new Date(endMs).toISOString(),
    });
    scheduledIds.add(candidate.id);
    cursorMs = endMs;
  }

  return {
    schemaVersion: 1,
    id: `night-${new Date(window.startMs).toISOString().slice(0, 10)}`,
    created: new Date(nowMs).toISOString(),
    approved: false,
    ledgerUntouched: true,
    window: {
      spec: window.spec,
      start: new Date(window.startMs).toISOString(),
      end: new Date(window.endMs).toISOString(),
    },
    limitsPath: input.limitsPath ?? null,
    limits,
    unloadGapMinutes,
    coldStartAllowanceMs: input.coldStartAllowanceMs ?? DEFAULT_COLD_START_MS * 2,
    judgeColdStartAllowanceMs: input.judgeColdStartAllowanceMs ?? DEFAULT_JUDGE_COLD_START_MS,
    stages,
    skipped,
    warnings: selection.warnings,
    unknownPacks: selection.unknownPacks,
  };
}

export function validateNightPlan(input: unknown): NightPlan {
  const v = asRecord(input, 'night plan');
  if (v.schemaVersion !== 1 || typeof v.id !== 'string' || !v.id.trim()) throw Error('Invalid night plan identity');
  if (typeof v.approved !== 'boolean' || v.ledgerUntouched !== true) throw Error('Invalid night plan approval flags');
  const win = asRecord(v.window, 'night plan window');
  if (
    typeof win.spec !== 'string' ||
    typeof win.start !== 'string' ||
    typeof win.end !== 'string' ||
    Number.isNaN(Date.parse(win.start)) ||
    Number.isNaN(Date.parse(win.end))
  )
    throw Error('Invalid night plan window');
  const { maxCases } = validateLimits(v.limits);
  if (!Array.isArray(v.stages) || !Array.isArray(v.skipped)) throw Error('Invalid night plan stages');
  const seen = new Set<string>();
  for (const s of v.stages) {
    const st = asRecord(s, 'night stage');
    if (
      typeof st.id !== 'string' ||
      !st.id ||
      seen.has(st.id) ||
      typeof st.pack !== 'string' ||
      typeof st.profile !== 'string' ||
      !['ollama', 'comfyui', 'llama.cpp', 'mlx-lm'].includes(String(st.runtime)) ||
      typeof st.model !== 'string' ||
      typeof st.endpoint !== 'string'
    )
      throw Error('Invalid night stage');
    const cases = st.pendingCases;
    if (!Array.isArray(cases) || !cases.length || cases.length > maxCases || cases.some((c) => typeof c !== 'string'))
      throw Error('Invalid night stage cases');
    seen.add(st.id);
  }
  return v as unknown as NightPlan;
}

export function preflightNightInputs(input: {
  packPaths: string[];
  profilePaths: string[];
  limitsPath: string;
  ledgerPath?: string;
  prioritiesPath?: string;
  reportPaths?: string[];
}): PreflightResult {
  const issues: PreflightIssue[] = [];
  const packs: Array<{ path: string; value: Pack }> = [];
  const profiles: Array<{ path: string; value: Profile }> = [];
  const reports: Report[] = [];
  let limits: Limits | null = null;
  let priorities: NightPriorities | null = null;
  let ledger: Ledger | { schemaVersion: 1; entries: Ledger['entries'] } = emptyLedger();

  const limitsResolved = resolve(input.limitsPath);
  if (!existsSync(limitsResolved)) {
    issues.push({
      kind: 'limits',
      path: input.limitsPath,
      message: `Missing limits file: ${input.limitsPath}`,
      fix: `Pass an existing limits file (for example --limits=examples/limits-night.json) or restore ${input.limitsPath}.`,
    });
  } else {
    try {
      limits = validateLimits(readJSON(limitsResolved));
    } catch (error) {
      issues.push({
        kind: 'limits',
        path: input.limitsPath,
        message: `Invalid limits file ${input.limitsPath}: ${error instanceof Error ? error.message : String(error)}`,
        fix: `Fix the JSON schema in ${input.limitsPath} to match examples/limits-night.json.`,
      });
    }
  }

  for (const p of input.packPaths) {
    const full = resolve(p);
    if (!existsSync(full)) {
      issues.push({
        kind: 'pack',
        path: p,
        message: `Missing pack file: ${p}`,
        fix: `Verify the pack path or checkout the pack file at ${p}.`,
      });
      continue;
    }
    try {
      packs.push({ path: p, value: validatePack(readJSON(full)) });
    } catch (error) {
      issues.push({
        kind: 'pack',
        path: p,
        message: `Invalid pack file ${p}: ${error instanceof Error ? error.message : String(error)}`,
        fix: `Run "gauntlet validate --pack=${p}" and fix the reported error.`,
      });
    }
  }

  for (const p of input.profilePaths) {
    const full = resolve(p);
    if (!existsSync(full)) {
      issues.push({
        kind: 'profile',
        path: p,
        message: `Missing profile file: ${p}`,
        fix: `Add or restore profile ${p} in this checkout (see examples/profiles/ for reference profiles).`,
      });
      continue;
    }
    try {
      profiles.push({ path: p, value: validateProfile(readJSON(full)) });
    } catch (error) {
      issues.push({
        kind: 'profile',
        path: p,
        message: `Invalid profile file ${p}: ${error instanceof Error ? error.message : String(error)}`,
        fix: `Run "gauntlet validate --pack=<pack> --profile=${p}" and fix the profile fields.`,
      });
    }
  }

  if (input.prioritiesPath) {
    const full = resolve(input.prioritiesPath);
    if (!existsSync(full)) {
      issues.push({
        kind: 'priorities',
        path: input.prioritiesPath,
        message: `Missing priorities file: ${input.prioritiesPath}`,
        fix: `Create ${input.prioritiesPath} with schemaVersion: 1 or omit --priorities.`,
      });
    } else {
      try {
        priorities = validateNightPriorities(readJSON(full));
      } catch (error) {
        issues.push({
          kind: 'priorities',
          path: input.prioritiesPath,
          message: `Invalid priorities file ${input.prioritiesPath}: ${error instanceof Error ? error.message : String(error)}`,
          fix: `Fix ${input.prioritiesPath} to match the schema in docs/decisions/night-plan.md.`,
        });
      }
    }
  }

  if (input.ledgerPath) {
    const full = resolve(input.ledgerPath);
    if (existsSync(full)) {
      try {
        ledger = validateLedger(readJSON(full));
      } catch (error) {
        issues.push({
          kind: 'ledger',
          path: input.ledgerPath,
          message: `Invalid ledger file ${input.ledgerPath}: ${error instanceof Error ? error.message : String(error)}`,
          fix: `Repair or recreate ${input.ledgerPath} before planning.`,
        });
      }
    }
  }

  for (const p of input.reportPaths ?? []) {
    const full = resolve(p);
    if (!existsSync(full)) {
      issues.push({
        kind: 'report',
        path: p,
        message: `Missing timing report: ${p}`,
        fix: `Remove ${p} from --reports or restore the saved report file.`,
      });
      continue;
    }
    try {
      reports.push(readJSON(full) as Report);
    } catch (error) {
      issues.push({
        kind: 'report',
        path: p,
        message: `Invalid timing report ${p}: ${error instanceof Error ? error.message : String(error)}`,
        fix: `Check that ${p} is valid JSON.`,
      });
    }
  }

  return { ok: issues.length === 0, issues, packs, profiles, limits, priorities, ledger, reports };
}

export function formatNightPlan(plan: NightPlan): string {
  const lines: string[] = [];
  lines.push(`Night plan ${plan.id} (window ${plan.window.spec}: ${plan.window.start} -> ${plan.window.end})`);
  lines.push(
    `Approval: ${plan.approved ? 'approved' : 'NOT approved (set "approved": true before running)'} | Ledger: untouched`,
  );
  if (plan.warnings.length) {
    lines.push('');
    lines.push('Warnings:');
    for (const w of plan.warnings) lines.push(`  - ${w}`);
  }
  lines.push('');
  if (!plan.stages.length) {
    lines.push('Scheduled stages: none');
  } else {
    lines.push(`Scheduled stages (${plan.stages.length}, sequential with ${plan.unloadGapMinutes}m unload gap):`);
    plan.stages.forEach((s, idx) => {
      lines.push(
        `  ${idx + 1}. ${s.id} [${s.runtime}] ${formatClock(Date.parse(s.plannedStart))}-${formatClock(Date.parse(s.plannedEnd))} (~${s.estimatedMinutes}m, basis: ${s.estimate.basis}) — ${s.reason}`,
      );
    });
  }
  if (plan.skipped.length) {
    lines.push('');
    lines.push(`Skipped (${plan.skipped.length}):`);
    for (const s of plan.skipped) {
      lines.push(`  - ${s.id} (~${s.estimatedMinutes}m, basis: ${s.basis}): ${s.reason}`);
    }
  }
  return lines.join('\n');
}
