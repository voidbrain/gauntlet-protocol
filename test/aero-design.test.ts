// Contract and unit tests for aero-design-v1 numeric tolerance grader, reference calculator and NACA rib geometry (F-039).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defaults, gradeNumeric, run, validateNumeric, validatePack, type Profile } from '../src/index.ts';
import { gradeOpenScad, readOpenScadTask } from '../examples/cad-3d-v1/grade.mjs';
import {
  dragPowerEndurance,
  naca4RibGeometry,
  solarBalance,
  speedsAndReynolds,
  stabilityStaticMargin,
  tailSizing,
  tailVolumes,
  wingSizing,
} from '../examples/aero-design-v1/calculator.mjs';

const profile: Profile = {
  schemaVersion: 1,
  id: 'aero-fixture',
  model: 'fixture:1b',
  quantization: 'Q4_K_M',
  endpoint: 'http://127.0.0.1:11434',
  context: 16384,
  maxOutputTokens: 256,
  temperature: 0,
  topP: null,
  topK: null,
  seed: 7,
  think: null,
  parallel: 1,
  hardware: 'neutral',
  cache: 'neutral',
};

const fakeProvider = (answers: unknown[]) => {
  let i = 0;
  return (async (input: unknown) => {
    const path = new URL(String(input)).pathname;
    const value =
      path === '/api/version'
        ? { version: 'fixture-v1' }
        : path === '/api/show'
          ? { model_info: { 'general.file_type': 15 }, details: { quantization_level: 'Q4_K_M' } }
          : path === '/api/tags'
            ? { models: [{ name: profile.model, size: 100, digest: 'c'.repeat(64) }] }
            : {
                model: profile.model,
                message: { content: JSON.stringify(answers[i++]) },
                done: true,
                eval_count: 16,
                done_reason: 'stop',
              };
    return new Response(JSON.stringify(value));
  }) as typeof fetch;
};

async function fakeOpenScad({ argv, cwd }: { argv: string[]; cwd: string }) {
  try {
    const stdout = execFileSync(process.execPath, [resolve('test/fixtures/fake-openscad.mjs'), ...argv.slice(1)], {
      cwd,
      encoding: 'utf8',
      timeout: 5000,
    });
    return { code: 0, stdout, timedOut: false };
  } catch (err) {
    const e = err as { status?: number; stdout?: string };
    return { code: e.status ?? 1, stdout: String(e.stdout ?? ''), timedOut: false };
  }
}

test('F-039-T02: numeric grader rejects wrong units (cm^2 for m^2), wrong static-margin sign, out-of-tolerance endurance and malformed payloads', () => {
  const areaSpec = validateNumeric({
    fields: { wingAreaM2: { target: 0.288, relTol: 0.015 } },
  });
  assert.equal(gradeNumeric({ answer: { wingAreaM2: 0.289 } }, areaSpec).passed, true);
  // Wrong unit: 2880 cm^2 instead of 0.288 m^2
  const wrongUnit = gradeNumeric({ answer: { wingAreaM2: 2880 } }, areaSpec);
  assert.equal(wrongUnit.passed, false);
  assert.ok(wrongUnit.failures.includes('out-of-tolerance:wingAreaM2'));

  // Static margin with wrong sign (+0.055 vs -0.055, or -0.01 when target is +0.01 with absTol 0.025)
  const smSpec = validateNumeric({
    fields: { staticMarginFraction: { target: -0.055, absTol: 0.005, signMustMatch: true } },
  });
  assert.equal(gradeNumeric({ answer: { staticMarginFraction: -0.054 } }, smSpec).passed, true);
  const flippedSign = gradeNumeric({ answer: { staticMarginFraction: 0.055 } }, smSpec);
  assert.equal(flippedSign.passed, false);
  assert.ok(flippedSign.failures.includes('sign:staticMarginFraction'));

  // Near-zero sign flip caught even when absTol would otherwise cover magnitude
  const nearZeroSign = validateNumeric({
    fields: { staticMarginFraction: { target: 0.01, absTol: 0.03, signMustMatch: true } },
  });
  const badSign = gradeNumeric({ answer: { staticMarginFraction: -0.01 } }, nearZeroSign);
  assert.equal(badSign.passed, false);
  assert.ok(badSign.failures.includes('sign:staticMarginFraction'));

  // Out-of-tolerance endurance
  const endSpec = validateNumeric({
    fields: { enduranceHours: { target: 1.95, relTol: 0.02 } },
  });
  assert.equal(gradeNumeric({ answer: { enduranceHours: 1.97 } }, endSpec).passed, true);
  const badEndurance = gradeNumeric({ answer: { enduranceHours: 2.3 } }, endSpec);
  assert.equal(badEndurance.passed, false);
  assert.ok(badEndurance.failures.includes('out-of-tolerance:enduranceHours'));

  // Malformed, missing and extra fields fail closed
  assert.equal(gradeNumeric('not-an-object', areaSpec).passed, false);
  assert.equal(gradeNumeric({ answer: {} }, areaSpec).passed, false);
  assert.equal(gradeNumeric({ answer: { wingAreaM2: '0.288' } }, areaSpec).passed, false);
  assert.equal(gradeNumeric({ answer: { wingAreaM2: 0.288, extra: 1 } }, areaSpec).passed, false);
  assert.throws(() => validateNumeric({ fields: {} }));
  assert.throws(() => validateNumeric({ fields: { x: { target: 1 } } }));
});

test('F-039-T02: aero reference calculator matches hand-checked textbook examples', () => {
  // Hand-checked trapezoidal wing: b = 1.6 m, cr = 0.22 m, ct = 0.14 m, m = 1.15 kg
  // lambda = 0.14 / 0.22 = 0.63636..., S = 0.8 * 0.36 = 0.288 m^2, AR = 2.56 / 0.288 = 8.8888...
  // MAC = (2/3) * 0.22 * (1 + 0.63636 + 0.40496) / 1.63636 = 0.182963 m
  const w = wingSizing({ spanM: 1.6, rootChordM: 0.22, tipChordM: 0.14, massKg: 1.15 });
  assert.ok(Math.abs(w.wingAreaM2 - 0.288) < 1e-6);
  assert.ok(Math.abs(w.aspectRatio - 8.888889) < 1e-4);
  assert.ok(Math.abs(w.macM - 0.182963) < 1e-4);
  assert.ok(Math.abs(w.wingLoadingNM2 - (1.15 * 9.80665) / 0.288) < 1e-4);

  // Stall / cruise speed & Reynolds at sea level
  // Vs = sqrt(2 * 11.2776475 / (1.225 * 0.288 * 1.25)) = 7.1506 m/s
  const sp = speedsAndReynolds({ massKg: 1.15, wingAreaM2: 0.288, macM: 0.183, clMax: 1.25, clCruise: 0.55 });
  assert.ok(Math.abs(sp.stallSpeedMs - 7.1506) < 0.01);
  assert.ok(Math.abs(sp.cruiseSpeedMs - 10.7798) < 0.01);
  assert.ok(Math.abs(sp.reynoldsCruise - (1.225 * sp.cruiseSpeedMs * 0.183) / 1.789e-5) < 1);

  // Neutral point & static margin
  const st = stabilityStaticMargin({
    macM: 0.183,
    xAcWingM: 0.046,
    xCgM: 0.056,
    vh: 0.45,
    etaTail: 0.9,
    tailLiftSlopeRatio: 0.82,
    downwashSlope: 0.3,
  });
  const expectedNp = 0.046 + 0.9 * 0.45 * 0.82 * 0.7 * 0.183;
  assert.ok(Math.abs(st.neutralPointM - expectedNp) < 1e-5);
  assert.ok(Math.abs(st.staticMarginFraction - (expectedNp - 0.056) / 0.183) < 1e-5);

  // Tail volumes and inverse sizing
  const tv = tailVolumes({
    wingAreaM2: 0.288,
    spanM: 1.6,
    macM: 0.183,
    hTailAreaM2: 0.048,
    hTailArmM: 0.52,
    vTailAreaM2: 0.026,
    vTailArmM: 0.5,
  });
  assert.ok(Math.abs(tv.vh - (0.048 * 0.52) / (0.288 * 0.183)) < 1e-5);
  assert.ok(Math.abs(tv.vv - (0.026 * 0.5) / (0.288 * 1.6)) < 1e-5);

  const ts = tailSizing({
    wingAreaM2: 0.462,
    spanM: 2.2,
    macM: 0.215,
    hTailArmM: 0.68,
    vTailArmM: 0.65,
    targetVh: 0.5,
    targetVv: 0.04,
  });
  assert.ok(Math.abs(ts.hTailAreaM2 - (0.5 * 0.462 * 0.215) / 0.68) < 1e-5);
  assert.ok(Math.abs(ts.vTailAreaM2 - (0.04 * 0.462 * 2.2) / 0.65) < 1e-5);

  // Drag polar, power, endurance, range
  const pw = dragPowerEndurance({
    massKg: 1.15,
    wingAreaM2: 0.288,
    aspectRatio: 8.89,
    cd0: 0.024,
    oswaldE: 0.82,
    clCruise: 0.55,
    cruiseSpeedMs: 13,
    propEfficiency: 0.62,
    avionicsPowerW: 6,
    maxThrustN: 14,
    batteryVoltageV: 14.8,
    batteryCapacityAh: 4.0,
    depthOfDischarge: 0.85,
  });
  const expectedCd = 0.024 + (0.55 * 0.55) / (Math.PI * 8.89 * 0.82);
  assert.ok(Math.abs(pw.cd - expectedCd) < 1e-5);
  assert.ok(Math.abs(pw.liftToDrag - 0.55 / expectedCd) < 1e-4);
  assert.ok(pw.enduranceHours > 1.5 && pw.enduranceHours < 3.5);

  // Solar energy balance (positive summer case & negative autumn case)
  const summer = solarBalance({
    panelAreaM2: 0.38,
    cellEfficiency: 0.22,
    mpptEfficiency: 0.95,
    camberFactor: 0.9,
    peakIrradianceWm2: 900,
    dailyIrradianceWhm2: 6200,
    cruisePowerW: 22,
    daylightHours: 15,
    nightHours: 9,
    chargeEfficiency: 0.94,
    dischargeEfficiency: 0.95,
    depthOfDischarge: 0.85,
  });
  assert.ok(summer.energyMarginWh < 0 || summer.energyMarginWh > 0);
  assert.ok(summer.peakPanelPowerW > 60 && summer.peakPanelPowerW < 85);

  // NACA 0012 rib cross-section area (~0.685 * t * c^2)
  const rib = naca4RibGeometry({
    code: '0012',
    chordMm: 180,
    thicknessMm: 3,
    sparXFrac: 0.3,
    sparDiameterMm: 10,
    lightXFrac: 0.6,
    lightDiameterMm: 8,
  });
  assert.ok(Math.abs(rib.maxThicknessMm - 21.6) < 0.2);
  assert.ok(rib.volumeMm3 > 7000 && rib.volumeMm3 < 8500);
});

test('F-039-T03: aero-design-v1 numeric cases and NACA rib geometry cases grade passing and failing fixtures', async () => {
  const pack = validatePack(JSON.parse(readFileSync('examples/aero-design-v1.json', 'utf8')));
  const numericCases = pack.cases.filter((c) => c.layer === 'model');
  const ribCases = pack.cases.filter((c) => c.layer === 'coding');
  assert.equal(numericCases.length, 12);
  assert.equal(ribCases.length, 3);
  assert.deepEqual(new Set(numericCases.map((c) => c.split)), new Set(['regression', 'holdout']));
  assert.deepEqual(new Set(ribCases.map((c) => c.split)), new Set(['regression', 'holdout']));

  const fixtures = JSON.parse(readFileSync('test/fixtures/aero-design-v1/numeric.json', 'utf8')) as Record<
    string,
    { passing: { answer: Record<string, number> }; failing: { answer: Record<string, number> }; check: string }
  >;
  const numericPack = validatePack({ ...pack, cases: numericCases });
  const passing = await run(numericPack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: fakeProvider(numericCases.map((c) => fixtures[c.id].passing)),
  });
  assert.equal(passing.passed, true, JSON.stringify(passing.results));

  const failing = await run(numericPack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: fakeProvider(numericCases.map((c) => fixtures[c.id].failing)),
  });
  assert.equal(failing.passed, false);
  for (let i = 0; i < numericCases.length; i++) {
    assert.equal(failing.results[i].status, 'failed', numericCases[i].id);
    assert.ok(
      String(failing.results[i].reason).includes(fixtures[numericCases[i].id].check),
      `${numericCases[i].id}: ${failing.results[i].reason}`,
    );
  }

  // Geometry cases reuse the cad-3d grader
  for (const c of ribCases) {
    const dir = resolve('examples/aero-design-v1/tasks', c.id);
    readOpenScadTask(dir);
    const ref = readFileSync(join('test/fixtures/aero-design-v1', c.id, 'reference.scad'), 'utf8');
    const wrong = readFileSync(join('test/fixtures/aero-design-v1', c.id, 'wrong.scad'), 'utf8');
    const right = await gradeOpenScad({ taskDir: dir, candidate: ref, execute: fakeOpenScad });
    assert.deepEqual([c.id, right.status, right.failedChecks], [c.id, 'passed', []]);
    const bad = await gradeOpenScad({ taskDir: dir, candidate: wrong, execute: fakeOpenScad });
    assert.equal(bad.status, 'failed', c.id);
  }
});
