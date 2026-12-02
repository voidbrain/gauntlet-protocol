// Deterministic fixed-wing and solar UAV reference physics calculator (F-039-T02).
// Pure functions with SI inputs and explicit unit-named outputs; formulas and citations live in docs/decisions/aero-design.md.
export const STANDARD_GRAVITY = 9.80665; // m/s^2
export const SEA_LEVEL_RHO = 1.225; // kg/m^3
export const SEA_LEVEL_MU = 1.789e-5; // Pa*s

export function wingSizing({ spanM, rootChordM, tipChordM, massKg, g = STANDARD_GRAVITY }) {
  const taperRatio = tipChordM / rootChordM;
  const wingAreaM2 = 0.5 * spanM * (rootChordM + tipChordM);
  const aspectRatio = (spanM * spanM) / wingAreaM2;
  const macM = (2 / 3) * rootChordM * ((1 + taperRatio + taperRatio * taperRatio) / (1 + taperRatio));
  const weightN = massKg * g;
  const wingLoadingNM2 = weightN / wingAreaM2;
  const wingLoadingKgM2 = massKg / wingAreaM2;
  return { taperRatio, wingAreaM2, aspectRatio, macM, weightN, wingLoadingNM2, wingLoadingKgM2 };
}

export function speedsAndReynolds({
  massKg,
  wingAreaM2,
  macM,
  clMax,
  clCruise,
  rho = SEA_LEVEL_RHO,
  mu = SEA_LEVEL_MU,
  g = STANDARD_GRAVITY,
}) {
  const weightN = massKg * g;
  const stallSpeedMs = Math.sqrt((2 * weightN) / (rho * wingAreaM2 * clMax));
  const cruiseSpeedMs = Math.sqrt((2 * weightN) / (rho * wingAreaM2 * clCruise));
  const reynoldsCruise = (rho * cruiseSpeedMs * macM) / mu;
  return { stallSpeedMs, cruiseSpeedMs, reynoldsCruise };
}

/**
 * @param {{ macM: number, xAcWingM?: number, xCgM: number, vh?: number, etaTail?: number, tailLiftSlopeRatio?: number, downwashSlope?: number, neutralPointM?: number }} params
 */
export function stabilityStaticMargin({
  macM,
  xAcWingM = 0,
  xCgM,
  vh = 0,
  etaTail = 1,
  tailLiftSlopeRatio = 1,
  downwashSlope = 0,
  neutralPointM: explicitNp = undefined,
}) {
  const neutralPointM =
    explicitNp !== undefined ? explicitNp : xAcWingM + etaTail * vh * tailLiftSlopeRatio * (1 - downwashSlope) * macM;
  const staticMarginFraction = (neutralPointM - xCgM) / macM;
  return { neutralPointM, staticMarginFraction };
}

export function tailVolumes({ wingAreaM2, spanM, macM, hTailAreaM2, hTailArmM, vTailAreaM2, vTailArmM }) {
  const vh = (hTailAreaM2 * hTailArmM) / (wingAreaM2 * macM);
  const vv = (vTailAreaM2 * vTailArmM) / (wingAreaM2 * spanM);
  return { vh, vv };
}

export function tailSizing({ wingAreaM2, spanM, macM, hTailArmM, vTailArmM, targetVh, targetVv }) {
  const hTailAreaM2 = (targetVh * wingAreaM2 * macM) / hTailArmM;
  const vTailAreaM2 = (targetVv * wingAreaM2 * spanM) / vTailArmM;
  return { hTailAreaM2, vTailAreaM2 };
}

/**
 * @param {{ massKg: number, wingAreaM2: number, aspectRatio: number, cd0: number, oswaldE: number, clCruise?: number, cruiseSpeedMs: number, propEfficiency: number, avionicsPowerW: number, maxThrustN: number, batteryVoltageV: number, batteryCapacityAh: number, depthOfDischarge: number, rho?: number, g?: number }} params
 */
export function dragPowerEndurance({
  massKg,
  wingAreaM2,
  aspectRatio,
  cd0,
  oswaldE,
  clCruise = undefined,
  cruiseSpeedMs,
  propEfficiency,
  avionicsPowerW,
  maxThrustN,
  batteryVoltageV,
  batteryCapacityAh,
  depthOfDischarge,
  rho = SEA_LEVEL_RHO,
  g = STANDARD_GRAVITY,
}) {
  const weightN = massKg * g;
  const q = 0.5 * rho * cruiseSpeedMs * cruiseSpeedMs;
  const cl = clCruise !== undefined ? clCruise : weightN / (q * wingAreaM2);
  const cd = cd0 + (cl * cl) / (Math.PI * aspectRatio * oswaldE);
  const liftToDrag = cl / cd;
  const dragN = q * wingAreaM2 * cd;
  const aeroPowerW = dragN * cruiseSpeedMs;
  const electricalPowerW = aeroPowerW / propEfficiency + avionicsPowerW;
  const thrustToWeight = maxThrustN / weightN;
  const usableBatteryWh = batteryVoltageV * batteryCapacityAh * depthOfDischarge;
  const enduranceHours = usableBatteryWh / electricalPowerW;
  const rangeKm = cruiseSpeedMs * enduranceHours * 3.6;
  return {
    cl,
    cd,
    liftToDrag,
    dragN,
    aeroPowerW,
    electricalPowerW,
    thrustToWeight,
    usableBatteryWh,
    enduranceHours,
    rangeKm,
  };
}

export function solarBalance({
  panelAreaM2,
  cellEfficiency,
  mpptEfficiency,
  camberFactor,
  peakIrradianceWm2,
  dailyIrradianceWhm2,
  cruisePowerW,
  daylightHours,
  nightHours,
  chargeEfficiency,
  dischargeEfficiency,
  depthOfDischarge,
}) {
  const peakPanelPowerW = peakIrradianceWm2 * panelAreaM2 * cellEfficiency * mpptEfficiency;
  const dailySolarHarvestWh = dailyIrradianceWhm2 * panelAreaM2 * cellEfficiency * mpptEfficiency * camberFactor;
  const daytimeCruiseWh = cruisePowerW * daylightHours;
  const nightBatteryDrawWh = (cruisePowerW * nightHours) / dischargeEfficiency;
  const energyMarginWh = dailySolarHarvestWh - daytimeCruiseWh - nightBatteryDrawWh / chargeEfficiency;
  const requiredBatteryWh = nightBatteryDrawWh / depthOfDischarge;
  return {
    peakPanelPowerW,
    dailySolarHarvestWh,
    daytimeCruiseWh,
    nightBatteryDrawWh,
    energyMarginWh,
    requiredBatteryWh,
  };
}

// NACA 4-digit airfoil upper/lower coordinates (closed trailing edge constant -0.1036 or standard -0.1015).
export function naca4Coordinates(code, chordMm, samples = 40) {
  if (!/^\d{4}$/.test(code)) throw Error('Invalid NACA 4-digit code: ' + code);
  const m = Number(code[0]) / 100;
  const p = Number(code[1]) / 10;
  const t = Number(code.slice(2)) / 100;
  const upper = [];
  const lower = [];
  for (let i = 0; i <= samples; i++) {
    const xFrac = 0.5 * (1 - Math.cos((Math.PI * i) / samples));
    const yt =
      5 *
      t *
      (0.2969 * Math.sqrt(xFrac) - 0.126 * xFrac - 0.3516 * xFrac ** 2 + 0.2843 * xFrac ** 3 - 0.1036 * xFrac ** 4);
    let yc = 0;
    let dyc = 0;
    if (m > 0 && p > 0) {
      if (xFrac < p) {
        yc = (m / (p * p)) * (2 * p * xFrac - xFrac * xFrac);
        dyc = ((2 * m) / (p * p)) * (p - xFrac);
      } else {
        yc = (m / ((1 - p) * (1 - p))) * (1 - 2 * p + 2 * p * xFrac - xFrac * xFrac);
        dyc = ((2 * m) / ((1 - p) * (1 - p))) * (p - xFrac);
      }
    }
    const theta = Math.atan(dyc);
    upper.push([(xFrac - yt * Math.sin(theta)) * chordMm, (yc + yt * Math.cos(theta)) * chordMm]);
    lower.push([(xFrac + yt * Math.sin(theta)) * chordMm, (yc - yt * Math.cos(theta)) * chordMm]);
  }
  return { upper, lower };
}

export function naca4RibGeometry({
  code,
  chordMm,
  thicknessMm,
  sparXFrac,
  sparDiameterMm,
  lightXFrac,
  lightDiameterMm,
}) {
  const { upper, lower } = naca4Coordinates(code, chordMm, 80);
  // Compute polygon area via shoelace formula
  const poly = [...upper, ...lower.slice(1, -1).reverse()];
  let area2 = 0;
  let minY = Infinity;
  let maxY = -Infinity;
  let minX = Infinity;
  let maxX = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i];
    const [x1, y1] = poly[(i + 1) % poly.length];
    area2 += x0 * y1 - x1 * y0;
    minX = Math.min(minX, x0);
    maxX = Math.max(maxX, x0);
    minY = Math.min(minY, y0);
    maxY = Math.max(maxY, y0);
  }
  const airfoilAreaMm2 = Math.abs(area2) / 2;
  const holeAreaMm2 = Math.PI * (sparDiameterMm / 2) ** 2 + Math.PI * (lightDiameterMm / 2) ** 2;
  const netAreaMm2 = airfoilAreaMm2 - holeAreaMm2;
  const volumeMm3 = netAreaMm2 * thicknessMm;
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;
  const camberAt = (xFrac) => {
    const m = Number(code[0]) / 100;
    const p = Number(code[1]) / 10;
    if (m === 0 || p === 0) return 0;
    return xFrac < p
      ? (m / (p * p)) * (2 * p * xFrac - xFrac * xFrac) * chordMm
      : (m / ((1 - p) * (1 - p))) * (1 - 2 * p + 2 * p * xFrac - xFrac * xFrac) * chordMm;
  };
  return {
    sizeX: maxX - minX,
    sizeY: maxY - minY,
    maxThicknessMm: maxY - minY,
    sizeZ: thicknessMm,
    airfoilAreaMm2,
    netAreaMm2,
    volumeMm3,
    sparCenterRel: [sparXFrac * chordMm - midX, camberAt(sparXFrac) - midY],
    lightCenterRel: [lightXFrac * chordMm - midX, camberAt(lightXFrac) - midY],
  };
}
