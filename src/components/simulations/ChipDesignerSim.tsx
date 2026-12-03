import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Cpu, RotateCcw } from 'lucide-react';
import type { SimulationCompletionPayload } from '../../types/career';

type GateType = 'AND' | 'OR' | 'XOR' | 'NAND' | 'NOR';

const GATE_DELAY_PS: Record<GateType, number> = {
  NAND: 18,
  NOR: 20,
  AND: 26,
  OR: 28,
  XOR: 42,
};

function evalGate(gate: GateType, a: boolean, b: boolean): boolean {
  switch (gate) {
    case 'AND':
      return a && b;
    case 'OR':
      return a || b;
    case 'XOR':
      return a !== b;
    case 'NAND':
      return !(a && b);
    case 'NOR':
      return !(a || b);
  }
}

interface ChipBlockSpec {
  level: number;
  title: string;
  description: string;
  clockBudgetPs: number;
  targetOutputs: [boolean, boolean, boolean, boolean]; // inputs (0,0), (0,1), (1,0), (1,1)
  signalNames: string;
  subjectTakeaway: string;
}

const BLOCKS: ChipBlockSpec[] = [
  {
    level: 1,
    title: 'Block 01: Half-Adder Carry & Sum Stage',
    description:
      'Design a 2-stage combinational circuit whose Stage 1 Gate outputs A ⊕ B (Sum) and Stage 2 Gate combines Stage 1 with B to match the target truth table [0, 0, 1, 0].',
    clockBudgetPs: 75,
    targetOutputs: [false, false, true, false], // (A XOR B) AND A => true only at (1,0)
    signalNames: 'OUT = (A [Gate1] B) [Gate2] A',
    subjectTakeaway: 'Computer Science (Boolean Truth Tables & XOR/AND gates) + Physics (Gate propagation delay).',
  },
  {
    level: 2,
    title: 'Block 02: Active-Low Fault Detector',
    description:
      'Synthesize an error flag that stays LOW (0) only when both sensors agree (0,0 or 1,1) and asserts HIGH (1) on mismatch, using minimal silicon delay.',
    clockBudgetPs: 75,
    targetOutputs: [false, true, true, false], // (A NAND B) AND (A OR B) -> XOR! Wait: Gate1(A,B) combined with (A OR B) or Gate2(Stage1, A)? Let's use clean architecture: Out = Gate2(Gate1(A, B), Gate3(A, B))
    signalNames: 'OUT = Gate3( Gate1(A, B), Gate2(A, B) )',
    subjectTakeaway: 'Boolean Algebra (Universal NAND/NOR synthesis) + Semiconductor RC switching speed.',
  },
  {
    level: 3,
    title: 'Block 03: Low-Latency Equality Comparator',
    description:
      'Build an XNOR equality check (outputs 1 when A === B: [1, 0, 0, 1]) within a tight 65 ps silicon timing budget.',
    clockBudgetPs: 65,
    targetOutputs: [true, false, false, true],
    signalNames: 'OUT = Gate3( Gate1(A, B), Gate2(A, B) )',
    subjectTakeaway: 'Digital Logic (De Morgan gate equivalence) + Critical Path Timing optimization.',
  },
];

const GATE_OPTIONS: GateType[] = ['AND', 'OR', 'XOR', 'NAND', 'NOR'];
const INPUT_ROWS: [boolean, boolean][] = [
  [false, false],
  [false, true],
  [true, false],
  [true, true],
];

interface ChipDesignerSimProps {
  onComplete: (payload: SimulationCompletionPayload) => void;
  initialLevel?: number;
}

export default function ChipDesignerSim({ onComplete, initialLevel = 1 }: ChipDesignerSimProps) {
  const [blockIdx, setBlockIdx] = useState(Math.min(BLOCKS.length - 1, Math.max(0, initialLevel - 1)));
  const [gate1, setGate1] = useState<GateType>('AND');
  const [gate2, setGate2] = useState<GateType>('OR');
  const [gate3, setGate3] = useState<GateType>('AND');
  const [submitted, setSubmitted] = useState(false);
  const [lastScore, setLastScore] = useState<number | null>(null);
  const [startTime, setStartTime] = useState(() => Date.now());

  const block = BLOCKS[blockIdx];

  const evaluation = useMemo(() => {
    const rows = INPUT_ROWS.map(([a, b], idx) => {
      const s1 = evalGate(gate1, a, b);
      const s2 = block.level === 1 ? a : evalGate(gate2, a, b);
      const out = block.level === 1 ? evalGate(gate2, s1, a) : evalGate(gate3, s1, s2);
      const expected = block.targetOutputs[idx];
      return {
        a: a ? 1 : 0,
        b: b ? 1 : 0,
        out: out ? 1 : 0,
        expected: expected ? 1 : 0,
        match: out === expected,
      };
    });

    const matchesCount = rows.filter((r) => r.match).length;
    const criticalDelayPs =
      block.level === 1
        ? GATE_DELAY_PS[gate1] + GATE_DELAY_PS[gate2]
        : Math.max(GATE_DELAY_PS[gate1], GATE_DELAY_PS[gate2]) + GATE_DELAY_PS[gate3];
    const timingOk = criticalDelayPs <= block.clockBudgetPs;

    return {
      rows,
      matchesCount,
      allMatched: matchesCount === 4,
      criticalDelayPs,
      timingOk,
    };
  }, [gate1, gate2, gate3, block]);

  const resetBlock = (nextIdx = blockIdx) => {
    setBlockIdx(nextIdx);
    setGate1('AND');
    setGate2('OR');
    setGate3('AND');
    setSubmitted(false);
    setLastScore(null);
    setStartTime(Date.now());
  };

  const handleTapeOut = () => {
    const truthScore = Math.round((evaluation.matchesCount / 4) * 75);
    const timingScore = evaluation.timingOk ? 25 : 8;
    const finalScore = Math.min(100, truthScore + timingScore);
    setLastScore(finalScore);
    setSubmitted(true);

    const durationSeconds = Math.max(8, Math.round((Date.now() - startTime) / 1000));
    onComplete({
      careerId: 'chip-designer',
      level: block.level,
      proficiencyScore: finalScore,
      durationSeconds,
      subjectsPracticed: ['Computer Science', 'Physics'],
      summaryNote: `${block.title} — ${evaluation.matchesCount}/4 truth rows, ${evaluation.criticalDelayPs}ps (${finalScore}%)`,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <p className="text-xs font-medium text-slate-500">CMOS Combinational Logic & Timing Workbench</p>
            <h3 className="text-lg font-semibold text-slate-900 mt-0.5">{block.title}</h3>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {BLOCKS.map((b, idx) => (
              <button
                key={b.level}
                type="button"
                onClick={() => resetBlock(idx)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  idx === blockIdx
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Block {b.level}
              </button>
            ))}
          </div>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed">{block.description}</p>

        {/* Interactive Silicon Gate Routing Canvas */}
        <div className="workbench-grid border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-mono text-slate-600 mb-3">{block.signalNames}</div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            {/* Gate 1 */}
            <div className="bg-white border border-slate-300 rounded-lg p-3.5">
              <div className="text-xs font-medium text-slate-500 mb-2">
                Stage 1 · Gate 1 (Inputs A, B)
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {GATE_OPTIONS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => { setGate1(g); setSubmitted(false); }}
                    className={`py-1.5 text-xs font-mono font-semibold rounded border transition-colors ${
                      gate1 === g
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <div className="text-[11px] font-mono text-slate-500 mt-2 tabular-nums">
                Delay: {GATE_DELAY_PS[gate1]} ps
              </div>
            </div>

            {/* Gate 2 */}
            <div className="bg-white border border-slate-300 rounded-lg p-3.5">
              <div className="text-xs font-medium text-slate-500 mb-2">
                {block.level === 1 ? 'Stage 2 · Gate 2 (Stage1, A)' : 'Stage 1 · Gate 2 (Inputs A, B)'}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {GATE_OPTIONS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => { setGate2(g); setSubmitted(false); }}
                    className={`py-1.5 text-xs font-mono font-semibold rounded border transition-colors ${
                      gate2 === g
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <div className="text-[11px] font-mono text-slate-500 mt-2 tabular-nums">
                Delay: {GATE_DELAY_PS[gate2]} ps
              </div>
            </div>

            {/* Gate 3 (Level 2 & 3) or Timing Summary (Level 1) */}
            {block.level > 1 ? (
              <div className="bg-white border border-slate-300 rounded-lg p-3.5">
                <div className="text-xs font-medium text-slate-500 mb-2">
                  Stage 2 · Gate 3 (Output)
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {GATE_OPTIONS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => { setGate3(g); setSubmitted(false); }}
                      className={`py-1.5 text-xs font-mono font-semibold rounded border transition-colors ${
                        gate3 === g
                          ? 'bg-sky-600 border-sky-600 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-2 tabular-nums">
                  Delay: {GATE_DELAY_PS[gate3]} ps
                </div>
              </div>
            ) : (
              <div className="bg-slate-900 text-white rounded-lg p-4 border border-slate-800">
                <div className="text-xs text-slate-400">Critical Path Delay</div>
                <div className={`text-xl font-mono font-semibold tabular-nums mt-1 ${evaluation.timingOk ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {evaluation.criticalDelayPs} ps
                </div>
                <div className="text-xs font-mono text-slate-400 mt-1 tabular-nums">
                  Clock Budget: ≤ {block.clockBudgetPs} ps
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right 35%: Live Truth Table & Timing Verifier */}
      <div className="lg:col-span-4 flex flex-col gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-sky-600" />
              <h4 className="text-sm font-semibold text-slate-900">Truth Table Verification</h4>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              {evaluation.matchesCount}/4 match
            </span>
          </div>

          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-center text-xs font-mono tabular-nums">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2">A</th>
                  <th className="py-2">B</th>
                  <th className="py-2">Target</th>
                  <th className="py-2">Your Out</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {evaluation.rows.map((r, i) => (
                  <tr key={i} className={r.match ? 'bg-emerald-50/50' : 'bg-rose-50/40'}>
                    <td className="py-2">{r.a}</td>
                    <td className="py-2">{r.b}</td>
                    <td className="py-2 font-semibold">{r.expected}</td>
                    <td className={`py-2 font-semibold ${r.match ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {r.out}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-xs py-2 border-t border-b border-slate-100">
            <span className="text-slate-600">Signal Time (Critical Delay)</span>
            <span className={`font-mono tabular-nums font-semibold ${evaluation.timingOk ? 'text-emerald-700' : 'text-amber-700'}`}>
              {evaluation.criticalDelayPs} ps / ≤ {block.clockBudgetPs} ps
            </span>
          </div>

          {!submitted ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTapeOut}
                className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors whitespace-nowrap"
              >
                Verify Silicon Timing
              </button>
              <button
                type="button"
                onClick={() => resetBlock(blockIdx)}
                aria-label="Reset gates"
                className="p-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div
              className={`p-4 rounded-lg border ${
                evaluation.allMatched && evaluation.timingOk
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-amber-50 border-amber-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {evaluation.allMatched && evaluation.timingOk ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-700" />
                  )}
                  <span className="text-sm font-semibold text-slate-900">
                    {evaluation.allMatched && evaluation.timingOk
                      ? 'PASS · Ready for Tape-Out'
                      : 'DEBUG · Check Logic or Delay'}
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
                  Edit Gates
                </button>
                {blockIdx < BLOCKS.length - 1 && (
                  <button
                    type="button"
                    onClick={() => resetBlock(blockIdx + 1)}
                    className="px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800"
                  >
                    Next Block
                  </button>
                )}
              </div>
            </div>
          )}

          <p className="pt-1 text-xs text-slate-600 leading-relaxed">{block.subjectTakeaway}</p>
        </div>
      </div>
    </div>
  );
}
