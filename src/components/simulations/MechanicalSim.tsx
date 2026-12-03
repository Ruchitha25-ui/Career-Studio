import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Cog, RotateCcw } from 'lucide-react';
import type { SimulationCompletionPayload } from '../../types/career';

interface GearboxSpec {
  level: number;
  title: string;
  description: string;
  inputRpm: number;
  inputTorqueNm: number;
  targetTorqueMin: number;
  targetTorqueMax: number;
  targetRpmMin: number;
  targetRpmMax: number;
  maxTempC: number;
  subjectTakeaway: string;
}

const SPECS: GearboxSpec[] = [
  {
    level: 1,
    title: 'Spec 01: Robotic Arm Lift Actuator',
    description:
      'Step down a fast 1,200 RPM motor to lift a heavy arm smoothly. Target 55–80 N·m output torque at 120–220 RPM with a Safety Factor ≥ 1.5.',
    inputRpm: 1200,
    inputTorqueNm: 10,
    targetTorqueMin: 55,
    targetTorqueMax: 80,
    targetRpmMin: 120,
    targetRpmMax: 220,
    maxTempC: 85,
    subjectTakeaway: 'Physics (Torque × Angular Velocity conservation) + Mathematics (Compound Gear Ratios).',
  },
  {
    level: 2,
    title: 'Spec 02: High-Speed Assembly Conveyor',
    description:
      'Deliver moderate torque (28–40 N·m) at brisk speed (320–450 RPM) without overheating past 80°C.',
    inputRpm: 1200,
    inputTorqueNm: 10,
    targetTorqueMin: 28,
    targetTorqueMax: 40,
    targetRpmMin: 320,
    targetRpmMax: 450,
    maxTempC: 80,
    subjectTakeaway: 'Mechanical Efficiency (Frictional heat dissipation) + Alloy Yield Strength.',
  },
  {
    level: 3,
    title: 'Spec 03: Compact EV Hill-Climb Reducer',
    description:
      'Multiply 15 N·m motor torque to 110–145 N·m output at 130–200 RPM. Choose a shaft alloy strong enough for high shear stress.',
    inputRpm: 1400,
    inputTorqueNm: 15,
    targetTorqueMin: 110,
    targetTorqueMax: 145,
    targetRpmMin: 130,
    targetRpmMax: 200,
    maxTempC: 90,
    subjectTakeaway: 'Physics (Shear Stress & Safety Factor = σ_yield / σ_applied) + Calculus optimization.',
  },
];

const ALLOYS = [
  { id: 'al6061', name: 'Aluminum 6061-T6', yieldLimitNm: 65, coolingBonus: 8 },
  { id: 'steel1045', name: 'Carbon Steel 1045', yieldLimitNm: 150, coolingBonus: 2 },
  { id: 'ti64', name: 'Titanium Ti-6Al-4V', yieldLimitNm: 240, coolingBonus: 0 },
];

interface MechanicalSimProps {
  onComplete: (payload: SimulationCompletionPayload) => void;
  initialLevel?: number;
}

export default function MechanicalSim({ onComplete, initialLevel = 1 }: MechanicalSimProps) {
  const [specIdx, setSpecIdx] = useState(Math.min(SPECS.length - 1, Math.max(0, initialLevel - 1)));
  const [n1, setN1] = useState(16);
  const [n2, setN2] = useState(32);
  const [n3, setN3] = useState(14);
  const [n4, setN4] = useState(42);
  const [alloyId, setAlloyId] = useState('steel1045');
  const [submitted, setSubmitted] = useState(false);
  const [lastScore, setLastScore] = useState<number | null>(null);
  const [startTime, setStartTime] = useState(() => Date.now());

  const spec = SPECS[specIdx];
  const alloy = ALLOYS.find((a) => a.id === alloyId) || ALLOYS[1];

  const physics = useMemo(() => {
    const ratio = (n2 / n1) * (n4 / n3);
    const efficiency = Math.max(0.82, 0.96 - ratio * 0.008);
    const outputRpm = Math.round(spec.inputRpm / ratio);
    const outputTorque = Number((spec.inputTorqueNm * ratio * efficiency).toFixed(1));
    const safetyFactor = Number((alloy.yieldLimitNm / Math.max(1, outputTorque)).toFixed(2));
    const tempC = Math.round(42 + (1 - efficiency) * 260 + spec.inputRpm * 0.01 - alloy.coolingBonus);

    const torqueOk = outputTorque >= spec.targetTorqueMin && outputTorque <= spec.targetTorqueMax;
    const rpmOk = outputRpm >= spec.targetRpmMin && outputRpm <= spec.targetRpmMax;
    const safetyOk = safetyFactor >= 1.5;
    const thermalOk = tempC <= spec.maxTempC;

    return {
      ratio: Number(ratio.toFixed(2)),
      efficiency: Math.round(efficiency * 100),
      outputRpm,
      outputTorque,
      safetyFactor,
      tempC,
      torqueOk,
      rpmOk,
      safetyOk,
      thermalOk,
    };
  }, [n1, n2, n3, n4, alloy, spec]);

  const resetSpec = (nextIdx = specIdx) => {
    setSpecIdx(nextIdx);
    setSubmitted(false);
    setLastScore(null);
    setStartTime(Date.now());
  };

  const handleTestBench = () => {
    let score = 0;
    if (physics.torqueOk) score += 35;
    else {
      const mid = (spec.targetTorqueMin + spec.targetTorqueMax) / 2;
      const diff = Math.abs(physics.outputTorque - mid) / mid;
      score += Math.max(5, Math.round(30 - diff * 40));
    }

    if (physics.rpmOk) score += 30;
    else {
      const mid = (spec.targetRpmMin + spec.targetRpmMax) / 2;
      const diff = Math.abs(physics.outputRpm - mid) / mid;
      score += Math.max(5, Math.round(25 - diff * 35));
    }

    if (physics.safetyOk) score += 20;
    if (physics.thermalOk) score += 15;

    const finalScore = Math.min(100, Math.max(0, score));
    setLastScore(finalScore);
    setSubmitted(true);

    const durationSeconds = Math.max(8, Math.round((Date.now() - startTime) / 1000));
    onComplete({
      careerId: 'mechanical-engineer',
      level: spec.level,
      proficiencyScore: finalScore,
      durationSeconds,
      subjectsPracticed: ['Physics', 'Mathematics'],
      summaryNote: `${spec.title} — ${physics.outputTorque} N·m @ ${physics.outputRpm} RPM (${finalScore}%)`,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <p className="text-xs font-medium text-slate-500">2-Stage Compound Gear Train</p>
            <h3 className="text-lg font-semibold text-slate-900 mt-0.5">{spec.title}</h3>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {SPECS.map((s, idx) => (
              <button
                key={s.level}
                type="button"
                onClick={() => resetSpec(idx)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  idx === specIdx
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Spec {s.level}
              </button>
            ))}
          </div>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed">{spec.description}</p>

        {/* Visual Gear Schematic + Live Telemetry */}
        <div className="workbench-grid border border-slate-200 rounded-xl p-4">
          <svg viewBox="0 0 540 160" className="w-full h-40" aria-label="Compound gear train diagram">
            <line x1="85" y1="80" x2="255" y2="80" stroke="#94A3B8" strokeWidth="4" />
            <line x1="255" y1="80" x2="435" y2="80" stroke="#94A3B8" strokeWidth="4" />

            {/* Gear 1 */}
            <circle cx="85" cy="80" r={16 + n1 * 0.6} fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
            <text x="85" y="76" textAnchor="middle" className="fill-slate-900 text-[11px] font-mono font-semibold">
              N1: {n1}T
            </text>
            <text x="85" y="92" textAnchor="middle" className="fill-slate-600 text-[10px] font-mono">
              {spec.inputRpm} RPM
            </text>

            {/* Gear 2 + Gear 3 compound shaft */}
            <circle cx="255" cy="80" r={16 + n2 * 0.75} fill="#F1F5F9" stroke="#475569" strokeWidth="2.5" />
            <circle cx="255" cy="80" r={10 + n3 * 0.55} fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
            <text x="255" y="34" textAnchor="middle" className="fill-slate-700 text-[11px] font-mono font-semibold">
              Stage 1: {n2}T / Stage 2: {n3}T
            </text>

            {/* Output Gear 4 */}
            <circle cx="435" cy="80" r={16 + n4 * 0.75} fill="#DCFCE7" stroke="#059669" strokeWidth="2.5" />
            <text x="435" y="76" textAnchor="middle" className="fill-slate-900 text-[11px] font-mono font-semibold">
              N4: {n4}T
            </text>
            <text x="435" y="92" textAnchor="middle" className="fill-emerald-800 text-[10px] font-mono">
              {physics.outputRpm} RPM
            </text>
          </svg>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 pt-3 border-t border-slate-200">
            <div className="bg-white rounded-lg p-3 border border-slate-200">
              <div className="text-xs text-slate-500">Gear Ratio (Multiplier)</div>
              <div className="text-base font-mono font-semibold tabular-nums text-slate-900">
                {physics.ratio} : 1
              </div>
            </div>
            <div className="bg-white rounded-lg p-3 border border-slate-200">
              <div className="text-xs text-slate-500">Twisting Force (Torque)</div>
              <div className={`text-base font-mono font-semibold tabular-nums ${physics.torqueOk ? 'text-emerald-700' : 'text-slate-900'}`}>
                {physics.outputTorque} N·m
              </div>
            </div>
            <div className="bg-white rounded-lg p-3 border border-slate-200">
              <div className="text-xs text-slate-500">Strength Margin</div>
              <div className={`text-base font-mono font-semibold tabular-nums ${physics.safetyOk ? 'text-emerald-700' : 'text-rose-700'}`}>
                {physics.safetyFactor}×
              </div>
            </div>
            <div className="bg-white rounded-lg p-3 border border-slate-200">
              <div className="text-xs text-slate-500">Casing Temp</div>
              <div className={`text-base font-mono font-semibold tabular-nums ${physics.thermalOk ? 'text-emerald-700' : 'text-amber-700'}`}>
                {physics.tempC} °C
              </div>
            </div>
          </div>
        </div>

        {/* Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
              <span>Input Pinion (N1)</span>
              <span className="font-mono tabular-nums">{n1} teeth</span>
            </div>
            <input
              type="range"
              min={10}
              max={30}
              value={n1}
              onChange={(e) => { setN1(Number(e.target.value)); setSubmitted(false); }}
              className="w-full accent-sky-600"
            />
          </label>
          <label className="block">
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
              <span>Stage 1 Driven (N2)</span>
              <span className="font-mono tabular-nums">{n2} teeth</span>
            </div>
            <input
              type="range"
              min={20}
              max={60}
              value={n2}
              onChange={(e) => { setN2(Number(e.target.value)); setSubmitted(false); }}
              className="w-full accent-sky-600"
            />
          </label>
          <label className="block">
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
              <span>Stage 2 Drive (N3)</span>
              <span className="font-mono tabular-nums">{n3} teeth</span>
            </div>
            <input
              type="range"
              min={10}
              max={30}
              value={n3}
              onChange={(e) => { setN3(Number(e.target.value)); setSubmitted(false); }}
              className="w-full accent-sky-600"
            />
          </label>
          <label className="block">
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
              <span>Output Bull Gear (N4)</span>
              <span className="font-mono tabular-nums">{n4} teeth</span>
            </div>
            <input
              type="range"
              min={24}
              max={72}
              value={n4}
              onChange={(e) => { setN4(Number(e.target.value)); setSubmitted(false); }}
              className="w-full accent-sky-600"
            />
          </label>
        </div>
      </div>

      {/* Right 35%: Material & Spec Verification */}
      <div className="lg:col-span-4 flex flex-col gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Cog className="w-4 h-4 text-sky-600" />
            <h4 className="text-sm font-semibold text-slate-900">Shaft Material & Spec Targets</h4>
          </div>

          <div className="space-y-2">
            {ALLOYS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => { setAlloyId(a.id); setSubmitted(false); }}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors ${
                  alloyId === a.id
                    ? 'border-sky-600 bg-sky-50 text-slate-900 font-medium'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="flex justify-between">
                  <span>{a.name}</span>
                  <span className="font-mono tabular-nums text-slate-500">Yield {a.yieldLimitNm} N·m</span>
                </div>
              </button>
            ))}
          </div>

          <div className="space-y-2 text-xs pt-2 border-t border-slate-100">
            <div className="flex justify-between">
              <span className="text-slate-600">Target Output Torque</span>
              <span className={`font-mono tabular-nums font-semibold ${physics.torqueOk ? 'text-emerald-700' : 'text-slate-800'}`}>
                {spec.targetTorqueMin}–{spec.targetTorqueMax} N·m
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Target Output Speed</span>
              <span className={`font-mono tabular-nums font-semibold ${physics.rpmOk ? 'text-emerald-700' : 'text-slate-800'}`}>
                {spec.targetRpmMin}–{spec.targetRpmMax} RPM
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Minimum Safety Factor</span>
              <span className={`font-mono tabular-nums font-semibold ${physics.safetyOk ? 'text-emerald-700' : 'text-rose-700'}`}>
                ≥ 1.50×
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Max Operating Temp</span>
              <span className={`font-mono tabular-nums font-semibold ${physics.thermalOk ? 'text-emerald-700' : 'text-amber-700'}`}>
                ≤ {spec.maxTempC} °C
              </span>
            </div>
          </div>

          {!submitted ? (
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={handleTestBench}
                className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors whitespace-nowrap"
              >
                Run Dynamometer Test
              </button>
              <button
                type="button"
                onClick={() => resetSpec(specIdx)}
                aria-label="Reset gearbox"
                className="p-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div
              className={`p-4 rounded-lg border ${
                (lastScore ?? 0) >= 80 ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {(lastScore ?? 0) >= 80 ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-700" />
                  )}
                  <span className="text-sm font-semibold text-slate-900">
                    {(lastScore ?? 0) >= 80 ? 'PASS · Gearbox Verified' : 'TUNE · Outside Spec Window'}
                  </span>
                </div>
                <span className="text-sm font-mono font-semibold tabular-nums">{lastScore}%</span>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                >
                  Adjust Gears
                </button>
                {specIdx < SPECS.length - 1 && (
                  <button
                    type="button"
                    onClick={() => resetSpec(specIdx + 1)}
                    className="px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800"
                  >
                    Next Spec
                  </button>
                )}
              </div>
            </div>
          )}

          <p className="pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
            {spec.subjectTakeaway}
          </p>
        </div>
      </div>
    </div>
  );
}
