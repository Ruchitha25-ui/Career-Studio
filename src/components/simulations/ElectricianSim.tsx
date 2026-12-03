import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Gauge, RotateCcw, Zap } from 'lucide-react';
import type { SimulationCompletionPayload } from '../../types/career';

interface ApplianceLoad {
  id: string;
  name: string;
  watts: number;
}

interface ElectricalJob {
  level: number;
  title: string;
  description: string;
  voltage: number;
  breakerLimits: [number, number]; // [Branch A amps, Branch B amps]
  requiresParallel: boolean;
  loads: ApplianceLoad[];
  subjectTakeaway: string;
}

const JOBS: ElectricalJob[] = [
  {
    level: 1,
    title: 'Job 01: Studio Lighting & Outlet Branch',
    description:
      'Wire 4 studio loads onto two 15A breakers at 120V. Ensure parallel wiring so every outlet gets full 120V, and keep each branch under 80% continuous load (12.0A).',
    voltage: 120,
    breakerLimits: [15, 15],
    requiresParallel: true,
    loads: [
      { id: 'lights', name: 'LED Studio Track (360W)', watts: 360 },
      { id: 'workstation', name: 'CAD Workstation (720W)', watts: 720 },
      { id: 'monitor', name: 'Dual Reference Monitors (480W)', watts: 480 },
      { id: 'printer', name: 'Plotter Printer (840W)', watts: 840 },
    ],
    subjectTakeaway: 'Physics (Parallel circuits maintain constant V, I = P/V) + Safety NEC 80% derating rule.',
  },
  {
    level: 2,
    title: 'Job 02: Kitchen GFCI Load Balancer',
    description:
      'Distribute high-wattage kitchen appliances across Breaker A (20A, safe continuous 16A) and Breaker B (15A, safe continuous 12A) without tripping.',
    voltage: 120,
    breakerLimits: [20, 15],
    requiresParallel: true,
    loads: [
      { id: 'espresso', name: 'Espresso Machine (1320W)', watts: 1320 },
      { id: 'microwave', name: 'Microwave Oven (1080W)', watts: 1080 },
      { id: 'fridge', name: 'Refrigerator Compressor (480W)', watts: 480 },
      { id: 'toaster', name: 'Toaster Oven (600W)', watts: 600 },
    ],
    subjectTakeaway: 'Physics (Ohm’s Law & Power P = V·I) + Algebra (Partitioning linear sums under capacity limits).',
  },
  {
    level: 3,
    title: 'Job 03: Fabrication Workshop Panel',
    description:
      'Assign 5 heavy workshop tools across two 20A circuits (safe limit 16.0A per branch) with parallel power distribution.',
    voltage: 120,
    breakerLimits: [20, 20],
    requiresParallel: true,
    loads: [
      { id: 'saw', name: 'Miter Saw (1440W)', watts: 1440 },
      { id: 'vac', name: 'Dust Extractor (960W)', watts: 960 },
      { id: 'compressor', name: 'Air Compressor (840W)', watts: 840 },
      { id: 'benchlight', name: 'Overhead Shop LEDs (240W)', watts: 240 },
      { id: 'charger', name: 'Battery Charger Bank (360W)', watts: 360 },
    ],
    subjectTakeaway: 'Electrical Engineering (Kirchhoff’s Current Law I_branch = ΣI_load) + Breaker Trip Curves.',
  },
];

interface ElectricianSimProps {
  onComplete: (payload: SimulationCompletionPayload) => void;
  initialLevel?: number;
}

export default function ElectricianSim({ onComplete, initialLevel = 1 }: ElectricianSimProps) {
  const [jobIdx, setJobIdx] = useState(Math.min(JOBS.length - 1, Math.max(0, initialLevel - 1)));
  const [topology, setTopology] = useState<'parallel' | 'series'>('series');
  const [assignments, setAssignments] = useState<Record<string, 'A' | 'B'>>({});
  const [branchEnabled, setBranchEnabled] = useState<[boolean, boolean]>([true, true]);
  const [submitted, setSubmitted] = useState(false);
  const [lastScore, setLastScore] = useState<number | null>(null);
  const [startTime, setStartTime] = useState(() => Date.now());

  const job = JOBS[jobIdx];

  const getBranch = (loadId: string, idx: number): 'A' | 'B' => {
    return assignments[loadId] || (idx % 2 === 0 ? 'A' : 'A');
  };

  const resetJob = (nextIdx = jobIdx) => {
    setJobIdx(nextIdx);
    setTopology('series');
    setAssignments({});
    setBranchEnabled([true, true]);
    setSubmitted(false);
    setLastScore(null);
    setStartTime(Date.now());
  };

  const metrics = useMemo(() => {
    let wattsA = 0;
    let wattsB = 0;
    let countA = 0;
    let countB = 0;

    job.loads.forEach((load, i) => {
      const b = getBranch(load.id, i);
      if (b === 'A') {
        wattsA += load.watts;
        countA += 1;
      } else {
        wattsB += load.watts;
        countB += 1;
      }
    });

    const ampsA = branchEnabled[0]
      ? topology === 'parallel'
        ? Number((wattsA / job.voltage).toFixed(1))
        : Number(((wattsA / job.voltage) / Math.max(1, countA)).toFixed(1))
      : 0;
    const ampsB = branchEnabled[1]
      ? topology === 'parallel'
        ? Number((wattsB / job.voltage).toFixed(1))
        : Number(((wattsB / job.voltage) / Math.max(1, countB)).toFixed(1))
      : 0;

    const safeLimitA = Number((job.breakerLimits[0] * 0.8).toFixed(1));
    const safeLimitB = Number((job.breakerLimits[1] * 0.8).toFixed(1));

    const trippedA = ampsA > job.breakerLimits[0];
    const trippedB = ampsB > job.breakerLimits[1];
    const withinSafeA = ampsA <= safeLimitA && countA > 0;
    const withinSafeB = ampsB <= safeLimitB && countB > 0;
    const voltagePerOutlet =
      topology === 'parallel' ? job.voltage : Math.round(job.voltage / Math.max(1, Math.max(countA, countB)));

    return {
      wattsA,
      wattsB,
      ampsA,
      ampsB,
      safeLimitA,
      safeLimitB,
      trippedA,
      trippedB,
      withinSafeA,
      withinSafeB,
      voltagePerOutlet,
      topologyOk: topology === 'parallel',
    };
  }, [job, assignments, topology, branchEnabled]);

  const handleInspect = () => {
    let score = 0;
    if (metrics.topologyOk) score += 35;
    if (branchEnabled[0] && branchEnabled[1]) score += 10;
    if (!metrics.trippedA && !metrics.trippedB) score += 20;
    if (metrics.withinSafeA) score += 18;
    if (metrics.withinSafeB) score += 17;

    const finalScore = Math.min(100, Math.max(0, score));
    setLastScore(finalScore);
    setSubmitted(true);

    const durationSeconds = Math.max(8, Math.round((Date.now() - startTime) / 1000));
    onComplete({
      careerId: 'electrician',
      level: job.level,
      proficiencyScore: finalScore,
      durationSeconds,
      subjectsPracticed: ['Physics', 'Mathematics'],
      summaryNote: `${job.title} — A: ${metrics.ampsA}A / B: ${metrics.ampsB}A (${finalScore}%)`,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <p className="text-xs font-medium text-slate-500">120V AC Panel & Multimeter Lab</p>
            <h3 className="text-lg font-semibold text-slate-900 mt-0.5">{job.title}</h3>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {JOBS.map((j, idx) => (
              <button
                key={j.level}
                type="button"
                onClick={() => resetJob(idx)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  idx === jobIdx
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Job {j.level}
              </button>
            ))}
          </div>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed">{job.description}</p>

        {/* Wiring Topology Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
          <div>
            <div className="text-xs font-semibold text-slate-900">Branch Wiring Topology</div>
            <div className="text-xs text-slate-600">
              Select how outlets are wired from each circuit breaker
            </div>
          </div>
          <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg">
            <button
              type="button"
              onClick={() => { setTopology('parallel'); setSubmitted(false); }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                topology === 'parallel' ? 'bg-sky-600 text-white' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              Parallel Bus (Full 120V)
            </button>
            <button
              type="button"
              onClick={() => { setTopology('series'); setSubmitted(false); }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                topology === 'series' ? 'bg-amber-600 text-white' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              Series Chain (Voltage Drops)
            </button>
          </div>
        </div>

        {/* Interactive Load Assignment Matrix */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-slate-700">
            Assign Each Appliance to Breaker A or Breaker B
          </div>
          {job.loads.map((load, idx) => {
            const branch = getBranch(load.id, idx);
            const amps = (load.watts / job.voltage).toFixed(1);
            return (
              <div
                key={load.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 bg-white"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900">{load.name}</div>
                  <div className="text-xs font-mono text-slate-500 tabular-nums">
                    Draws {amps} A @ {job.voltage} V
                  </div>
                </div>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {(['A', 'B'] as const).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => {
                        setAssignments((prev) => ({ ...prev, [load.id]: b }));
                        setSubmitted(false);
                      }}
                      className={`px-3 py-1 text-xs font-mono font-medium rounded-md transition-colors ${
                        branch === b
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Breaker {b}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right 35%: Digital Multimeter & Breaker Panel */}
      <div className="lg:col-span-4 flex flex-col gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-sky-600" />
            <h4 className="text-sm font-semibold text-slate-900">Multimeter & Breaker Panel</h4>
          </div>

          <div className="bg-slate-900 text-slate-100 rounded-lg p-4 space-y-3 border border-slate-800">
            <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
              <span className="text-slate-400">Outlet Voltage Probe</span>
              <span className={`font-mono font-semibold tabular-nums ${metrics.topologyOk ? 'text-emerald-400' : 'text-amber-400'}`}>
                {metrics.voltagePerOutlet} V AC
              </span>
            </div>

            {[
              {
                label: `Breaker A (${job.breakerLimits[0]}A)`,
                amps: metrics.ampsA,
                safe: metrics.safeLimitA,
                tripped: metrics.trippedA,
                ok: metrics.withinSafeA,
                enabled: branchEnabled[0],
                toggle: () => setBranchEnabled(([a, b]) => [!a, b]),
              },
              {
                label: `Breaker B (${job.breakerLimits[1]}A)`,
                amps: metrics.ampsB,
                safe: metrics.safeLimitB,
                tripped: metrics.trippedB,
                ok: metrics.withinSafeB,
                enabled: branchEnabled[1],
                toggle: () => setBranchEnabled(([a, b]) => [a, !b]),
              },
            ].map((br) => (
              <div key={br.label} className="bg-slate-950 rounded-md p-3 border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300">{br.label}</span>
                  <button
                    type="button"
                    onClick={br.toggle}
                    className={`px-2 py-0.5 text-[11px] font-mono rounded ${
                      br.enabled ? 'bg-sky-600 text-white' : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {br.enabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className={`text-lg font-mono font-semibold tabular-nums ${br.tripped ? 'text-rose-400' : br.ok ? 'text-emerald-400' : 'text-amber-300'}`}>
                    {br.amps} A
                  </span>
                  <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                    Safe ≤ {br.safe} A
                  </span>
                </div>
                <div className="mt-1 text-[11px] font-mono">
                  {br.tripped ? (
                    <span className="text-rose-400">TRIPPED · OVERCURRENT</span>
                  ) : br.ok ? (
                    <span className="text-emerald-400">NOMINAL · BALANCED</span>
                  ) : (
                    <span className="text-amber-300">WARNING · ABOVE 80% DERATE</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {!submitted ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleInspect}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors whitespace-nowrap"
              >
                <Zap className="w-4 h-4" />
                Run Safety Inspection
              </button>
              <button
                type="button"
                onClick={() => resetJob(jobIdx)}
                aria-label="Reset panel"
                className="p-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div
              className={`p-4 rounded-lg border ${
                (lastScore ?? 0) >= 85 ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {(lastScore ?? 0) >= 85 ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-700" />
                  )}
                  <span className="text-sm font-semibold text-slate-900">
                    {(lastScore ?? 0) >= 85 ? 'PASS · Code Compliant' : 'REWIRE · Check Topology/Load'}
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
                  Adjust Wiring
                </button>
                {jobIdx < JOBS.length - 1 && (
                  <button
                    type="button"
                    onClick={() => resetJob(jobIdx + 1)}
                    className="px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800"
                  >
                    Next Job
                  </button>
                )}
              </div>
            </div>
          )}

          <p className="pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
            {job.subjectTakeaway}
          </p>
        </div>
      </div>
    </div>
  );
}
