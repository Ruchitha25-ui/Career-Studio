import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Rocket, RotateCcw } from 'lucide-react';
import type { SimulationCompletionPayload } from '../../types/career';

interface FlightMission {
  level: number;
  title: string;
  description: string;
  targetApogeeMinKm: number;
  targetApogeeMaxKm: number;
  maxGForce: number;
  maxQLimitKpa: number;
  subjectTakeaway: string;
}

const MISSIONS: FlightMission[] = [
  {
    level: 1,
    title: 'Mission 01: Suborbital Weather Sounding',
    description:
      'Launch a scientific atmospheric probe above the Kármán line (100–130 km apogee) while keeping peak dynamic pressure (Max-Q) ≤ 45 kPa.',
    targetApogeeMinKm: 100,
    targetApogeeMaxKm: 130,
    maxGForce: 5.5,
    maxQLimitKpa: 45,
    subjectTakeaway: 'Physics (Kinematics & Aerodynamic Drag ½ρv²CdA) + Vectors (Pitch angle vertical lift).',
  },
  {
    level: 2,
    title: 'Mission 02: Microgravity Experiment Arc',
    description:
      'Reach a 180–225 km suborbital research corridor with steep trajectory and controlled aerodynamic drag.',
    targetApogeeMinKm: 180,
    targetApogeeMaxKm: 225,
    maxGForce: 6.0,
    maxQLimitKpa: 48,
    subjectTakeaway: 'Calculus (Velocity integration over changing propellant mass) + Rocket Equation principles.',
  },
  {
    level: 3,
    title: 'Mission 03: CubeSat Deployment Apogee',
    description:
      'Deliver a small satellite stage to 280–330 km altitude without exceeding 5.5 G payload acceleration or 42 kPa Max-Q.',
    targetApogeeMinKm: 280,
    targetApogeeMaxKm: 330,
    maxGForce: 5.5,
    maxQLimitKpa: 42,
    subjectTakeaway: 'Aerospace Dynamics (Thrust-to-Weight trade-offs) + Structural Fairing Drag minimization.',
  },
];

const FAIRINGS = [
  { id: 'blunt', label: 'Blunt Payload Cap', cd: 0.58 },
  { id: 'conical', label: 'Conical Nose Fairing', cd: 0.34 },
  { id: 'ogive', label: 'Von Kármán Ogive', cd: 0.21 },
];

interface AerospaceSimProps {
  onComplete: (payload: SimulationCompletionPayload) => void;
  initialLevel?: number;
}

export default function AerospaceSim({ onComplete, initialLevel = 1 }: AerospaceSimProps) {
  const [missionIdx, setMissionIdx] = useState(Math.min(MISSIONS.length - 1, Math.max(0, initialLevel - 1)));
  const [twr, setTwr] = useState(1.65);
  const [fuelFraction, setFuelFraction] = useState(68);
  const [pitchDeg, setPitchDeg] = useState(78);
  const [fairingId, setFairingId] = useState('conical');
  const [submitted, setSubmitted] = useState(false);
  const [lastScore, setLastScore] = useState<number | null>(null);
  const [startTime, setStartTime] = useState(() => Date.now());

  const mission = MISSIONS[missionIdx];
  const fairing = FAIRINGS.find((f) => f.id === fairingId) || FAIRINGS[1];

  const flight = useMemo(() => {
    const sinPitch = Math.sin((pitchDeg * Math.PI) / 180);
    const dragPenalty = 1 - fairing.cd * 0.45;
    const effectiveDv = (fuelFraction * 42 * (twr * 0.55 + 0.45) * dragPenalty) / 100; // km/s scaled
    const apogeeKm = Math.round(effectiveDv * effectiveDv * sinPitch * 4.9);
    const peakG = Number((twr * (1 + (fuelFraction / 100) * 1.4)).toFixed(2));
    const maxQKpa = Math.round(fairing.cd * 95 * (twr / 1.4) * (0.7 + sinPitch * 0.3));
    const downrangeKm = Math.round(apogeeKm * Math.cos((pitchDeg * Math.PI) / 180) * 3.1);

    const apogeeOk = apogeeKm >= mission.targetApogeeMinKm && apogeeKm <= mission.targetApogeeMaxKm;
    const gOk = peakG <= mission.maxGForce;
    const qOk = maxQKpa <= mission.maxQLimitKpa;

    // SVG trajectory path normalized
    const maxGraphAlt = 380;
    const peakY = Math.max(16, 145 - (Math.min(apogeeKm, maxGraphAlt) / maxGraphAlt) * 125);
    const endX = Math.min(460, 120 + downrangeKm * 0.85);
    const midX = (40 + endX) / 2;

    const targetTopY = Math.max(12, 145 - (mission.targetApogeeMaxKm / maxGraphAlt) * 125);
    const targetBotY = Math.max(12, 145 - (mission.targetApogeeMinKm / maxGraphAlt) * 125);

    return {
      apogeeKm,
      peakG,
      maxQKpa,
      downrangeKm,
      apogeeOk,
      gOk,
      qOk,
      pathD: `M 40 145 Q ${midX} ${peakY} ${endX} 145`,
      targetTopY,
      targetBotY,
    };
  }, [twr, fuelFraction, pitchDeg, fairing, mission]);

  const resetMission = (nextIdx = missionIdx) => {
    setMissionIdx(nextIdx);
    setSubmitted(false);
    setLastScore(null);
    setStartTime(Date.now());
  };

  const handleLaunch = () => {
    let score = 0;
    if (flight.apogeeOk) score += 50;
    else {
      const mid = (mission.targetApogeeMinKm + mission.targetApogeeMaxKm) / 2;
      const err = Math.abs(flight.apogeeKm - mid) / mid;
      score += Math.max(8, Math.round(42 - err * 50));
    }
    if (flight.gOk) score += 25;
    if (flight.qOk) score += 25;

    const finalScore = Math.min(100, Math.max(0, score));
    setLastScore(finalScore);
    setSubmitted(true);

    const durationSeconds = Math.max(8, Math.round((Date.now() - startTime) / 1000));
    onComplete({
      careerId: 'aerospace-engineer',
      level: mission.level,
      proficiencyScore: finalScore,
      durationSeconds,
      subjectsPracticed: ['Physics', 'Mathematics'],
      summaryNote: `${mission.title} — Apogee ${flight.apogeeKm} km, Max-Q ${flight.maxQKpa} kPa (${finalScore}%)`,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <p className="text-xs font-medium text-slate-500">Atmospheric Ascent & Trajectory Simulator</p>
            <h3 className="text-lg font-semibold text-slate-900 mt-0.5">{mission.title}</h3>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {MISSIONS.map((m, idx) => (
              <button
                key={m.level}
                type="button"
                onClick={() => resetMission(idx)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  idx === missionIdx
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Mission {m.level}
              </button>
            ))}
          </div>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed">{mission.description}</p>

        {/* Trajectory Canvas */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <svg viewBox="0 0 500 165" className="w-full h-44" aria-label="Rocket ascent trajectory">
            <rect
              x="20"
              y={flight.targetTopY}
              width="460"
              height={Math.max(8, flight.targetBotY - flight.targetTopY)}
              fill="#059669"
              fillOpacity="0.22"
              stroke="#10B981"
              strokeDasharray="4 4"
            />
            <text x="28" y={flight.targetTopY + 11} className="fill-emerald-300 text-[10px] font-mono">
              Target Band: {mission.targetApogeeMinKm}–{mission.targetApogeeMaxKm} km
            </text>
            <line x1="20" y1="145" x2="480" y2="145" stroke="#475569" strokeWidth="1.5" />
            <path
              d={flight.pathD}
              fill="none"
              stroke={flight.apogeeOk ? '#38BDF8' : '#FBBF24'}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="40" cy="145" r="4" fill="#38BDF8" />
          </svg>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 pt-3 border-t border-slate-800 text-slate-100">
            <div>
              <div className="text-xs text-slate-400">Peak Height (Apogee)</div>
              <div className={`text-base font-mono font-semibold tabular-nums ${flight.apogeeOk ? 'text-emerald-400' : 'text-amber-300'}`}>
                {flight.apogeeKm} km
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Peak Gravity Load</div>
              <div className={`text-base font-mono font-semibold tabular-nums ${flight.gOk ? 'text-emerald-400' : 'text-rose-400'}`}>
                {flight.peakG} G
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Air Pressure (Max-Q)</div>
              <div className={`text-base font-mono font-semibold tabular-nums ${flight.qOk ? 'text-emerald-400' : 'text-rose-400'}`}>
                {flight.maxQKpa} kPa
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Flight Distance</div>
              <div className="text-base font-mono font-semibold tabular-nums text-slate-200">
                {flight.downrangeKm} km
              </div>
            </div>
          </div>
        </div>

        {/* Flight Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block">
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
              <span>Thrust / Weight (TWR)</span>
              <span className="font-mono tabular-nums">{twr.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={1.15}
              max={2.6}
              step={0.05}
              value={twr}
              onChange={(e) => { setTwr(Number(e.target.value)); setSubmitted(false); }}
              className="w-full accent-sky-600"
            />
          </label>
          <label className="block">
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
              <span>Propellant Mass</span>
              <span className="font-mono tabular-nums">{fuelFraction}%</span>
            </div>
            <input
              type="range"
              min={40}
              max={86}
              value={fuelFraction}
              onChange={(e) => { setFuelFraction(Number(e.target.value)); setSubmitted(false); }}
              className="w-full accent-sky-600"
            />
          </label>
          <label className="block">
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
              <span>Pitch Angle (θ)</span>
              <span className="font-mono tabular-nums">{pitchDeg}°</span>
            </div>
            <input
              type="range"
              min={45}
              max={89}
              value={pitchDeg}
              onChange={(e) => { setPitchDeg(Number(e.target.value)); setSubmitted(false); }}
              className="w-full accent-sky-600"
            />
          </label>
        </div>
      </div>

      {/* Right 35%: Fairing & Launch Control */}
      <div className="lg:col-span-4 flex flex-col gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Rocket className="w-4 h-4 text-sky-600" />
            <h4 className="text-sm font-semibold text-slate-900">Nose Fairing & Envelope Limits</h4>
          </div>

          <div className="space-y-2">
            {FAIRINGS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => { setFairingId(f.id); setSubmitted(false); }}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors ${
                  fairingId === f.id
                    ? 'border-sky-600 bg-sky-50 text-slate-900 font-medium'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="flex justify-between">
                  <span>{f.label}</span>
                  <span className="font-mono tabular-nums text-slate-500">Cd {f.cd}</span>
                </div>
              </button>
            ))}
          </div>

          <div className="space-y-2 text-xs pt-2 border-t border-slate-100">
            <div className="flex justify-between">
              <span className="text-slate-600">Apogee Window</span>
              <span className={`font-mono tabular-nums font-semibold ${flight.apogeeOk ? 'text-emerald-700' : 'text-slate-800'}`}>
                {mission.targetApogeeMinKm}–{mission.targetApogeeMaxKm} km
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Max Acceleration</span>
              <span className={`font-mono tabular-nums font-semibold ${flight.gOk ? 'text-emerald-700' : 'text-rose-700'}`}>
                ≤ {mission.maxGForce} G
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Max Dynamic Pressure</span>
              <span className={`font-mono tabular-nums font-semibold ${flight.qOk ? 'text-emerald-700' : 'text-rose-700'}`}>
                ≤ {mission.maxQLimitKpa} kPa
              </span>
            </div>
          </div>

          {!submitted ? (
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={handleLaunch}
                className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors whitespace-nowrap"
              >
                Simulate Launch
              </button>
              <button
                type="button"
                onClick={() => resetMission(missionIdx)}
                aria-label="Reset mission"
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
                    {(lastScore ?? 0) >= 85 ? 'PASS · Nominal Flight' : 'ADJUST · Off Corridor'}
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
                  Re-Tune
                </button>
                {missionIdx < MISSIONS.length - 1 && (
                  <button
                    type="button"
                    onClick={() => resetMission(missionIdx + 1)}
                    className="px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800"
                  >
                    Next Mission
                  </button>
                )}
              </div>
            </div>
          )}

          <p className="pt-2 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
            {mission.subjectTakeaway}
          </p>
        </div>
      </div>
    </div>
  );
}
