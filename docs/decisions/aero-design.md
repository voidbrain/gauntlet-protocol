# aero-design-v1: fixed-wing and solar UAV design calculations (F-039-T01)

Design for `examples/aero-design-v1.json`, a domain pack measuring whether local models can perform small autonomous fixed-wing and solar UAV physics calculations accurately and generate parametrised wing-rib CAD geometry.

Owner request 2026-11-28 in the consumer session (`𖣂 nerv` chat): *"extend to autonomous wing design, maybe solar, also including physics, calculations, ratios"*. `𖣂 nerv` is the first consumer; Gauntlet holds no consumer-specific state.

## Answer format and numeric tolerance grader

Numeric model cases use `responseFormat: "json"` and `expected: { "kind": "numeric", "value": { "fields": { ... } } }` (`src/numeric.ts`, catalog grader `numeric-v1`). Every model reply must be a JSON object of the form:

```json
{ "answer": { "<metricNameWithUnit>": 0.42 } }
```

- Units are encoded in every prompt and every field name (for example `wingAreaM2`, `stallSpeedMs`, `staticMarginFraction`, `enduranceHours`, `batteryCapacityWh`) so unit slips (`cm²` vs `m²`, `g` vs `kg`, `%` vs fraction) fail deterministically.
- **Tolerances:** derived engineering quantities use relative tolerance `relTol` (1–2 %, default `0.015`); signed stability quantities and angles use absolute tolerance `absTol` (for example `0.005` on static margin fraction, `0.5` on degrees) plus `signMustMatch: true` (default for non-zero targets) so a flipped sign on static margin always fails even near zero.
- **Extra or missing fields:** missing, non-numeric, non-finite (`NaN`/`Infinity`) or unexpected extra keys fail closed; failure reasons name only field keys and check kinds, never raw model output.

## Case families and reference formulas

All deterministic reference values are computed by `examples/aero-design-v1/calculator.mjs` (pure code, unit-tested against hand-checked textbook examples; standard sea-level air density $\rho_0 = 1.225\ \text{kg/m}^3$, dynamic viscosity $\mu_0 = 1.789 \times 10^{-5}\ \text{Pa}\cdot\text{s}$, $g = 9.80665\ \text{m/s}^2$ unless a case explicitly states otherwise).

| Family | Formulas | Primary reference | Tolerance rule |
|---|---|---|---|
| **1. Sizing ratios** | Taper $\lambda = c_t / c_r$; trapezoidal area $S = \frac{b}{2}(c_r + c_t)$; aspect ratio $AR = b^2 / S$; mean aerodynamic chord $\bar{c} = \frac{2}{3} c_r \frac{1 + \lambda + \lambda^2}{1 + \lambda}$; weight $W = m g$; wing loading $W/S$ ($\text{N/m}^2$ and $\text{kg/m}^2$). | Raymer, *Aircraft Design: A Conceptual Approach*, Ch. 7; Anderson, *Introduction to Flight*, Ch. 5. | `relTol: 0.015` (1.5 %) |
| **2. Speeds & Reynolds** | Stall speed $V_s = \sqrt{\frac{2 W}{\rho S C_{L,\max}}}$; level cruise speed $V_c = \sqrt{\frac{2 W}{\rho S C_{L,c}}}$; chord Reynolds number $Re = \frac{\rho V \bar{c}}{\mu}$. | Anderson, *Introduction to Flight*, Ch. 5–6. | `relTol: 0.015` (1.5 %) |
| **3. Longitudinal stability** | Static margin $SM = \frac{x_{NP} - x_{CG}}{\bar{c}}$ (positive when CG is forward of NP); neutral point from two-surface approximation $x_{NP} = x_{ac,w} + \eta_t V_H \frac{a_t}{a_w}(1 - \frac{d\varepsilon}{d\alpha}) \bar{c}$. | Nelson, *Flight Stability and Automatic Control*, Ch. 2; Etkin & Reid, *Dynamics of Flight*, Ch. 2. | `absTol: 0.005`, `signMustMatch: true` |
| **4. Tail volume coefficients** | Horizontal tail volume $V_H = \frac{S_h l_h}{S \bar{c}}$; vertical tail volume $V_V = \frac{S_v l_v}{S b}$. | Raymer, Ch. 6; Roskam, *Airplane Design*, Part II. | `relTol: 0.015` (1.5 %) |
| **5. Drag polar, power, T/W, endurance & range** | $C_D = C_{D0} + \frac{C_L^2}{\pi AR e}$; $L/D = C_L / C_D$; $D = \frac{1}{2}\rho V^2 S C_D$; aerodynamic power $P_{req} = D V$; electrical bus power $P_{elec} = \frac{P_{req}}{\eta_{prop}} + P_{av}$; $T/W = T_{\max}/W$; usable battery energy $E_{usable} = V_{nom} C_{Ah} \cdot DoD$; endurance $t = E_{usable} / P_{elec}$ (h); range $R = 3.6\, V\, t$ (km). | Anderson, Ch. 6; Raymer, Ch. 12–13. | `relTol: 0.02` (2 %) |
| **6. Solar energy balance** | Peak PV power $P_{pv,peak} = G_{peak} A_{pv} \eta_{pv} \eta_{mppt}$; daily harvest $E_{day} = H_{day} A_{pv} \eta_{pv} \eta_{mppt} \eta_{camber}$ (Wh, with $H_{day}$ in $\text{Wh/m}^2$ for stated latitude and month); daytime draw $E_{day,load} = P_{elec} t_{day}$; night battery draw $E_{night,batt} = \frac{P_{elec} t_{night}}{\eta_{dis}}$; net daily energy margin $E_{margin} = E_{day} - E_{day,load} - \frac{E_{night,batt}}{\eta_{chg}}$; minimum pack capacity $E_{pack} = \frac{E_{night,batt}}{DoD}$. | Noth, *Design of Solar Powered Airplanes for Continuous Flight* (ETH Zurich, 2008). | `relTol: 0.02` (2 %); `signMustMatch: true` on `energyMarginWh` |
| **7. Rib & spar geometry** | NACA 4-digit half-thickness $y_t(x) = 5 t c \left(0.2969\sqrt{x/c} - 0.1260(x/c) - 0.3516(x/c)^2 + 0.2843(x/c)^3 - 0.1015(x/c)^4\right)$ with standard quadratic camber line; OpenSCAD extrusion graded by `examples/cad-3d-v1/grade.mjs` (`sizeX`, `sizeY`, `sizeZ`, `volume`, `closedSolid`, `holes` for main spar and lightening hole). | Abbott & von Doenhoff, *Theory of Wing Sections*; NACA Technical Report 460. | Outer `±0.5 mm`, holes `±0.2 mm`, volume `±4 %`, closed solid |

## Case list (12 numeric + 3 geometry cases)

Neutral invented small UAVs (a 1.6 m thermal/survey glider, a 1.2 m mapping trainer, a 2.5 m summer solar wing at 45° N, a 3.0 m autumn solar wing at 40° N, and NACA 0012 / 2412 / 4412 wing ribs). Split evenly across `regression` (8 cases: 6 numeric + 2 geometry) and `holdout` (7 cases: 6 numeric + 1 geometry); 7 of 15 prompts are in Italian.

| Case ID | Layer / Split | Lang | Aircraft / scenario (one-line summary for `F-039-T04` owner realism review) |
|---|---|---|---|
| `aero-sizing-glider-160-regression` | model / regression | EN | 1.6 m span, 1.15 kg survey glider with tapered wing ($c_r=0.22$ m, $c_t=0.14$ m): wing area, AR, MAC and wing loading. |
| `aero-sizing-solar-250-holdout` | model / holdout | IT | Ala solare da 2.5 m, 1.85 kg, rastremata ($c_r=0.26$ m, $c_t=0.18$ m): superficie alare, allungamento, MAC e carico alare. |
| `aero-speeds-glider-160-regression` | model / regression | IT | Aliante da 1.6 m ($m=1.15$ kg, $S=0.288\ \text{m}^2$, $\bar{c}=0.183$ m, $C_{L,\max}=1.25$, $C_{L,c}=0.55$): velocità di stallo, crociera e numero di Reynolds. |
| `aero-speeds-altitude-holdout` | model / holdout | EN | 2.0 m patrol wing ($m=2.1$ kg, $S=0.42\ \text{m}^2$, $\bar{c}=0.21$ m) at 1500 m density ($\rho=1.058\ \text{kg/m}^3$, $\mu=1.74\times 10^{-5}$): stall speed, cruise speed, Reynolds number. |
| `aero-stability-sm-regression` | model / regression | EN | 1.6 m glider ($\bar{c}=0.183$ m, $x_{ac,w}=0.046$ m, $V_H=0.45$, $\eta_t=0.9$, $a_t/a_w=0.82$, $d\varepsilon/d\alpha=0.30$, $x_{CG}=0.056$ m): neutral point and positive static margin. |
| `aero-stability-aft-cg-holdout` | model / holdout | IT | Verifica stabilità con baricentro arretrato ($x_{CG}=0.095$ m vs $x_{NP}=0.084$ m, $\bar{c}=0.20$ m): margine statico negativo (instabile, segno verificato). |
| `aero-tail-volume-regression` | model / regression | IT | Motoaliante da 1.6 m ($S=0.288\ \text{m}^2$, $b=1.6$ m, $\bar{c}=0.183$ m, $S_h=0.048\ \text{m}^2$, $l_h=0.52$ m, $S_v=0.026\ \text{m}^2$, $l_v=0.50$ m): coefficienti di volume di coda $V_H$ e $V_V$. |
| `aero-tail-sizing-holdout` | model / holdout | EN | 2.2 m mapping UAV ($S=0.462\ \text{m}^2$, $b=2.2$ m, $\bar{c}=0.215$ m, $l_h=0.68$ m, $l_v=0.65$ m) targeting $V_H=0.50$ and $V_V=0.040$: required $S_h$ and $S_v$. |
| `aero-power-endurance-regression` | model / regression | EN | 1.6 m glider cruising at 13 m/s ($C_{D0}=0.024$, $C_L=0.55$, $AR=8.89$, $e=0.82$, $\eta_{prop}=0.62$, $P_{av}=6$ W, 4S 4.0 Ah Li-Ion at 85 % DoD, $T_{\max}=14$ N): $C_D$, $L/D$, $P_{elec}$, $T/W$, endurance and range. |
| `aero-power-endurance-holdout` | model / holdout | IT | Ala da ricognizione 2.0 m a 15 m/s ($m=2.2$ kg, $S=0.42\ \text{m}^2$, $C_{D0}=0.026$, $AR=9.52$, $e=0.80$, $\eta_{prop}=0.65$, $P_{av}=8$ W, 4S 5.0 Ah 80 % DoD, $T_{\max}=18$ N): $C_L$, $C_D$, $P_{elec}$, autonomia e raggio. |
| `aero-solar-summer-250-regression` | model / regression | IT | Ala solare 2.5 m a 45° N a giugno ($A_{pv}=0.44\ \text{m}^2$, $\eta_{pv}=0.22$, $\eta_{mppt}=0.95$, $\eta_{camber}=0.90$, $G_{peak}=900\ \text{W/m}^2$, $H_{day}=6500\ \text{Wh/m}^2$, $P_{elec}=16$ W, $t_{day}=15$ h, $t_{night}=9$ h, $\eta_{chg}=0.94$, $\eta_{dis}=0.95$, $DoD=0.85$): potenza di picco, energia giornaliera, margine netto positivo e batteria minima per la notte. |
| `aero-solar-autumn-300-holdout` | model / holdout | EN | 3.0 m solar wing at 40° N in October ($A_{pv}=0.48\ \text{m}^2$, $\eta_{pv}=0.22$, $\eta_{mppt}=0.95$, $\eta_{camber}=0.90$, $G_{peak}=750\ \text{W/m}^2$, $H_{day}=3600\ \text{Wh/m}^2$, $P_{elec}=22$ W, $t_{day}=11$ h, $t_{night}=13$ h, $\eta_{chg}=0.94$, $\eta_{dis}=0.95$, $DoD=0.85$): peak power, daily harvest, negative energy margin (cannot sustain 24 h) and required night battery capacity. |
| `aero-rib-naca0012-regression` | coding / regression | EN | NACA 0012 wing rib (`c=180 mm`, thickness `3 mm`) with Ø 10 mm main spar hole at 30 % chord and Ø 8 mm lightening hole at 60 % chord (graded by `cad-3d`). |
| `aero-rib-naca2412-regression` | coding / regression | IT | Centina alare NACA 2412 (`c=200 mm`, spessore `3 mm`) con foro longherone Ø 12 mm al 30 % della corda e foro alleggerimento Ø 10 mm al 60 % della corda. |
| `aero-rib-naca4412-holdout` | coding / holdout | EN | NACA 4412 wing rib (`c=160 mm`, thickness `4 mm`) with Ø 8 mm main spar hole at 30 % chord and Ø 6 mm lightening hole at 60 % chord. |

## Owner review (`F-039-T04`)

Before running `F-039-T05` (night run on local models), the owner reviews the one-line scenario table above and flags any unrealistic aircraft dimensions, weights, efficiencies or irradiance inputs.
