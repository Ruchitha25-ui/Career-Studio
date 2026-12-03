import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Compass, Grid, RotateCcw, Sun } from 'lucide-react';
import type { SimulationCompletionPayload } from '../../types/career';

type ZoneType = 'empty' | 'atrium' | 'studio' | 'lab' | 'utility' | 'column';

interface BriefSpec {
  level: number;
  title: string;
  description: string;
  requiredCounts: {
    atrium: number;
    studio: number;
    lab: number;
    utility: number;
  };
  minSouthWindows: number;
  maxUnsupportedSpan: number;
  subjectTakeaway: string;
}

const BRIEFS: BriefSpec[] = [
  {
    level: 1,
    title: 'Brief 01: Sunlit Community Clinic',
    description:
      'Design a compact ground-floor clinic. Place the Entry Atrium along the South edge, keep exam studios sunlit, and avoid unsupported spans wider than 3 cells.',
    requiredCounts: { atrium: 2, studio: 4, lab: 2, utility: 2 },
    minSouthWindows: 3,
    maxUnsupportedSpan: 3,
    subjectTakeaway: 'Geometry (Area budgets in m²) + Physics (Solar daylighting & structural column spacing).',
  },
  {
    level: 2,
    title: 'Brief 02: Passive-Solar Science Wing',
    description:
      'Balance wet chemistry labs with bright drafting studios. Maximize South glazing while keeping all rooms connected cleanly to the Atrium.',
    requiredCounts: { atrium: 3, studio: 4, lab: 4, utility: 2 },
    minSouthWindows: 4,
    maxUnsupportedSpan: 3,
    subjectTakeaway: 'Trigonometry (Solar azimuth exposure) + Statics (Load-bearing column intervals).',
  },
  {
    level: 3,
    title: 'Brief 03: Zero-Energy Makerspace Hub',
    description:
      'High-density studio and fabrication wing requiring structural columns to break up long roof spans and strong South daylight capture.',
    requiredCounts: { atrium: 3, studio: 5, lab: 4, utility: 2 },
    minSouthWindows: 5,
    maxUnsupportedSpan: 2,
    subjectTakeaway: 'Structural Engineering (Moment span reduction via columns) + Spatial Circulation.',
  },
];

const ROWS = 4;
const COLS = 6;
const CELL_SQM = 16; // 4m x 4m structural bay = 16 m²

const ZONE_META: Record<ZoneType, { label: string; short: string; cellClass: string }> = {
  empty: { label: 'Open Site', short: '·', cellClass: 'bg-slate-50 border-slate-200 text-slate-400' },
  atrium: { label: 'Entry Atrium', short: 'ATR', cellClass: 'bg-sky-50 border-sky-300 text-sky-900' },
  studio: { label: 'Studio / Exam', short: 'STU', cellClass: 'bg-amber-50 border-amber-300 text-amber-900' },
  lab: { label: 'Lab / Workshop', short: 'LAB', cellClass: 'bg-emerald-50 border-emerald-300 text-emerald-900' },
  utility: { label: 'Core & Utility', short: 'UTL', cellClass: 'bg-slate-200 border-slate-400 text-slate-800' },
  column: { label: 'Load Column', short: 'COL', cellClass: 'bg-slate-800 border-slate-900 text-white' },
};

interface ArchitectSimProps {
  onComplete: (payload: SimulationCompletionPayload) => void;
  initialLevel?: number;
}

export default function ArchitectSim({ onComplete, initialLevel = 1 }: ArchitectSimProps) {
  const [briefIdx, setBriefIdx] = useState(Math.min(BRIEFS.length - 1, Math.max(0, initialLevel - 1)));
  const [brush, setBrush] = useState<ZoneType>('atrium');
  const [grid, setGrid] = useState<ZoneType[][]>(() =>
    Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => 'empty'))
  );
  const [southWindows, setSouthWindows] = useState<boolean[]>(() => Array(COLS).fill(false));
  const [submitted, setSubmitted] = useState(false);
  const [lastScore, setLastScore] = useState<number | null>(null);
  const [startTime, setStartTime] = useState(() => Date.now());

  const brief = BRIEFS[briefIdx];

  const resetDesign = (nextIdx = briefIdx) => {
    setBriefIdx(nextIdx);
    setGrid(Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => 'empty')));
    setSouthWindows(Array(COLS).fill(false));
    setSubmitted(false);
    setLastScore(null);
    setStartTime(Date.now());
  };

  const paintCell = (r: number, c: number) => {
    if (submitted) return;
    setGrid((prev) =>
      prev.map((row, ri) =>
        ri === r ? row.map((cell, ci) => (ci === c ? (cell === brush ? 'empty' : brush) : cell)) : row
      )
    );
  };

  const toggleSouthWindow = (col: number) => {
    if (submitted) return;
    setSouthWindows((prev) => prev.map((val, i) => (i === col ? !val : val)));
  };

  const analysis = useMemo(() => {
    const counts = { atrium: 0, studio: 0, lab: 0, utility: 0, column: 0 };
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const z = grid[r][c];
        if (z !== 'empty') counts[z] += 1;
      }
    }

    // Check connectivity of all occupied non-column rooms using BFS
    const occupied: [number, number][] = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (grid[r][c] !== 'empty' && grid[r][c] !== 'column') {
          occupied.push([r, c]);
        }
      }
    }

    let connected = occupied.length === 0;
    if (occupied.length > 0) {
      const visited = new Set<string>();
      const queue: [number, number][] = [occupied[0]];
      visited.add(`${occupied[0][0]},${occupied[0][1]}`);
      while (queue.length > 0) {
        const [cr, cc] = queue.shift()!;
        const dirs = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
        for (const [dr, dc] of dirs) {
          const nr = cr + dr;
          const nc = cc + dc;
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
            const cell = grid[nr][nc];
            const key = `${nr},${nc}`;
            if (cell !== 'empty' && cell !== 'column' && !visited.has(key)) {
              visited.add(key);
              queue.push([nr, nc]);
            }
          }
        }
      }
      connected = visited.size === occupied.length;
    }

    // Check max continuous horizontal unsupported span (non-empty, non-column cells in a row)
    let maxSpan = 0;
    for (let r = 0; r < ROWS; r++) {
      let run = 0;
      for (let c = 0; c < COLS; c++) {
        const z = grid[r][c];
        if (z !== 'empty' && z !== 'column') {
          run += 1;
          if (run > maxSpan) maxSpan = run;
        } else {
          run = 0;
        }
      }
    }

    // Valid South windows must sit against an occupied room on bottom row
    const activeSouthWindows = southWindows.filter(
      (hasWin, c) => hasWin && grid[ROWS - 1][c] !== 'empty' && grid[ROWS - 1][c] !== 'column'
    ).length;

    const areaMatches =
      counts.atrium >= brief.requiredCounts.atrium &&
      counts.studio >= brief.requiredCounts.studio &&
      counts.lab >= brief.requiredCounts.lab &&
      counts.utility >= brief.requiredCounts.utility;

    const spanOk = maxSpan > 0 && maxSpan <= brief.maxUnsupportedSpan;
    const daylightOk = activeSouthWindows >= brief.minSouthWindows;
    const totalAreaSqm = occupied.length * CELL_SQM;

    return {
      counts,
      connected,
      maxSpan,
      spanOk,
      activeSouthWindows,
      daylightOk,
      areaMatches,
      totalAreaSqm,
      occupiedCount: occupied.length,
    };
  }, [grid, southWindows, brief]);

  const handleVerify = () => {
    let score = 0;
    const reqEntries = Object.entries(brief.requiredCounts) as [
      keyof BriefSpec['requiredCounts'],
      number
    ][];
    let matchedRooms = 0;
    for (const [key, req] of reqEntries) {
      if (analysis.counts[key] >= req) matchedRooms += 1;
    }
    score += Math.round((matchedRooms / 4) * 40);
    if (analysis.daylightOk) score += 25;
    else score += Math.round((analysis.activeSouthWindows / brief.minSouthWindows) * 20);
    if (analysis.spanOk) score += 20;
    if (analysis.connected && analysis.occupiedCount > 0) score += 15;

    const finalScore = Math.min(100, Math.max(0, score));
    setLastScore(finalScore);
    setSubmitted(true);

    const durationSeconds = Math.max(10, Math.round((Date.now() - startTime) / 1000));
    onComplete({
      careerId: 'architect',
      level: brief.level,
      proficiencyScore: finalScore,
      durationSeconds,
      subjectsPracticed: ['Mathematics', 'Physics'],
      summaryNote: `${brief.title} — ${analysis.totalAreaSqm} m² plan (${finalScore}%)`,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <p className="text-xs font-medium text-slate-500">
              4m × 4m Structural Bay Grid (16 m² per bay)
            </p>
            <h3 className="text-lg font-semibold text-slate-900 mt-0.5">
              {brief.title}
            </h3>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {BRIEFS.map((b, idx) => (
              <button
                key={b.level}
                type="button"
                onClick={() => resetDesign(idx)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  idx === briefIdx
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Brief {b.level}
              </button>
            ))}
          </div>
        </div>

        <p className="text-sm text-slate-700 mt-3 leading-relaxed">{brief.description}</p>

        {/* Zone Brush Toolbar */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {(Object.keys(ZONE_META) as ZoneType[])
            .filter((k) => k !== 'empty')
            .map((zone) => (
              <button
                key={zone}
                type="button"
                onClick={() => setBrush(zone)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  brush === zone
                    ? 'border-sky-600 bg-sky-50 text-sky-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                {ZONE_META[zone].label}
              </button>
            ))}
        </div>

        {/* Interactive Floorplan Drafting Board */}
        <div className="mt-4 workbench-grid p-4 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between text-xs font-mono text-slate-500 mb-2">
            <span className="flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" /> NORTH ELEVATION
            </span>
            <span className="tabular-nums">Total Floor Area: {analysis.totalAreaSqm} m²</span>
          </div>

          <div className="grid grid-cols-6 gap-2">
            {grid.map((row, r) =>
              row.map((cell, c) => (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => paintCell(r, c)}
                  className={`h-16 rounded-lg border-2 flex flex-col items-center justify-center transition-transform active:scale-95 ${ZONE_META[cell].cellClass}`}
                >
                  <span className="text-xs font-mono font-semibold">{ZONE_META[cell].short}</span>
                  <span className="text-[11px] opacity-75 tabular-nums">
                    {cell === 'column' ? 'Beam' : cell === 'empty' ? '' : '16m²'}
                  </span>
                </button>
              ))
            )}
          </div>

          {/* South Glazing Wall Bar */}
          <div className="mt-3 pt-3 border-t border-slate-300/70">
            <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
              <span className="flex items-center gap-1.5 font-medium">
                <Sun className="w-3.5 h-3.5 text-amber-600" />
                Click South Wall Bays to Install Daylight Windows
              </span>
              <span className="font-mono tabular-nums">
                {analysis.activeSouthWindows} / {brief.minSouthWindows} required
              </span>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {southWindows.map((hasWin, col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => toggleSouthWindow(col)}
                  className={`py-1.5 rounded-md border text-xs font-mono transition-colors ${
                    hasWin
                      ? 'bg-amber-100 border-amber-400 text-amber-900 font-semibold'
                      : 'bg-white border-slate-300 text-slate-500 hover:border-slate-400'
                  }`}
                >
                  {hasWin ? 'Glazing' : 'Wall'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right 35%: Code Compliance & Metrics */}
      <div className="lg:col-span-4 flex flex-col gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Grid className="w-4 h-4 text-sky-600" />
            <h4 className="text-sm font-semibold text-slate-900">Design & Structural Checks</h4>
          </div>

          <div className="space-y-2.5 text-xs">
            {(Object.keys(brief.requiredCounts) as (keyof BriefSpec['requiredCounts'])[]).map((k) => {
              const cur = analysis.counts[k];
              const req = brief.requiredCounts[k];
              const ok = cur >= req;
              return (
                <div key={k} className="flex items-center justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-700 font-medium">{ZONE_META[k].label}</span>
                  <span className={`font-mono tabular-nums font-semibold ${ok ? 'text-emerald-700' : 'text-slate-600'}`}>
                    {ok ? 'OK · ' : ''}{cur} / {req} bays
                  </span>
                </div>
              );
            })}

            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-700 font-medium">South Daylight Glazing</span>
              <span className={`font-mono tabular-nums font-semibold ${analysis.daylightOk ? 'text-emerald-700' : 'text-amber-700'}`}>
                {analysis.daylightOk ? 'PASS · ' : ''}{analysis.activeSouthWindows} / {brief.minSouthWindows}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-700 font-medium">Max Unsupported Span</span>
              <span className={`font-mono tabular-nums font-semibold ${analysis.spanOk ? 'text-emerald-700' : 'text-rose-700'}`}>
                {analysis.maxSpan} / ≤{brief.maxUnsupportedSpan} bays
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5">
              <span className="text-slate-700 font-medium">Room Circulation</span>
              <span className={`font-mono font-semibold ${analysis.connected && analysis.occupiedCount > 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                {analysis.occupiedCount === 0 ? 'Empty' : analysis.connected ? 'CONNECTED' : 'ISOLATED ZONE'}
              </span>
            </div>
          </div>

          {!submitted ? (
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={analysis.occupiedCount === 0}
                onClick={handleVerify}
                className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-45 transition-colors whitespace-nowrap"
              >
                Submit Blueprint Review
              </button>
              <button
                type="button"
                onClick={() => resetDesign(briefIdx)}
                aria-label="Clear floorplan"
                className="p-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div
              className={`p-4 rounded-lg border ${
                (lastScore ?? 0) >= 80
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-amber-50 border-amber-200'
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
                    {(lastScore ?? 0) >= 80 ? 'PASS · Approved Plan' : 'REVISE · Check Spans/Glazing'}
                  </span>
                </div>
                <span className="text-sm font-mono font-semibold tabular-nums">{lastScore}%</span>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => resetDesign(briefIdx)}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                >
                  Revise Plan
                </button>
                {briefIdx < BRIEFS.length - 1 && (
                  <button
                    type="button"
                    onClick={() => resetDesign(briefIdx + 1)}
                    className="px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800"
                  >
                    Next Brief
                  </button>
                )}
              </div>
            </div>
          )}

          <p className="pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
            {brief.subjectTakeaway}
          </p>
        </div>
      </div>
    </div>
  );
}
