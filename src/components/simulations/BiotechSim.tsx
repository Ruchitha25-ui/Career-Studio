import React, { useMemo, useRef, useState } from 'react';
import { Dna, RotateCcw } from 'lucide-react';
import type { SimulationCompletionPayload } from '../../types/career';
import SimResultBanner from './SimResultBanner';

type RnaBase = 'A' | 'U' | 'C' | 'G';
type DnaBase = 'A' | 'T' | 'C' | 'G';

const COMPLEMENT: Record<DnaBase, RnaBase> = {
  A: 'U',
  T: 'A',
  C: 'G',
  G: 'C',
};

interface BiotechAssay {
  level: number;
  title: string;
  description: string;
  targetDna: DnaBase[];
  optimalTempC: number;
  optimalPh: number;
  denatureTempC: number;
  subjectTakeaway: string;
}

const ASSAYS: BiotechAssay[] = [
  {
    level: 1,
    title: 'Assay 01: Recombinant Insulin Synthesis',
    description:
      'Pair the complementary guide-RNA bases against the target DNA motif, then tune the E. coli bioreactor around 37°C and pH 7.0 for peak enzyme yield.',
    targetDna: ['A', 'T', 'G', 'C', 'C', 'A', 'T', 'G'],
    optimalTempC: 37,
    optimalPh: 7.0,
    denatureTempC: 47,
    subjectTakeaway: 'Biology (DNA→RNA Base Pairing A-U, T-A, C-G) + Chemistry (Neutral pH 7.0 enzyme catalysis).',
  },
  {
    level: 2,
    title: 'Assay 02: Thermophilic Enzyme Reaction',
    description:
      'Synthesize the gRNA target strand and optimize a heat-tolerant polymerase bioreactor (optimal near 68°C, slightly alkaline pH 7.8).',
    targetDna: ['G', 'G', 'C', 'T', 'A', 'A', 'C', 'T'],
    optimalTempC: 68,
    optimalPh: 7.8,
    denatureTempC: 82,
    subjectTakeaway: 'Chemistry (Arrhenius reaction rate acceleration vs thermal protein unfolding) + Molecular Genetics.',
  },
  {
    level: 3,
    title: 'Assay 03: Acidophilic Bioprocess Fermentation',
    description:
      'Target the promoter locus via gRNA complementarity and stabilize a citric-acid fermentation culture near 32°C and acidic pH 5.2.',
    targetDna: ['T', 'A', 'C', 'G', 'G', 'T', 'A', 'C'],
    optimalTempC: 32,
    optimalPh: 5.2,
    denatureTempC: 44,
    subjectTakeaway: 'Chemistry (Acid-base equilibria & pKa buffering) + Biotechnology Yield Modeling.',
  },
];

const RNA_BASES: RnaBase[] = ['A', 'U', 'C', 'G'];

interface BiotechSimProps {
  onComplete: (payload: SimulationCompletionPayload) => void;
  initialLevel?: number;
}

export default function BiotechSim({ onComplete, initialLevel = 1 }: BiotechSimProps) {
  const [assayIdx, setAssayIdx] = useState(Math.min(ASSAYS.length - 1, Math.max(0, initialLevel - 1)));
  const [grna, setGrna] = useState<RnaBase[]>(() => Array(8).fill('A'));
  const [tempC, setTempC] = useState(25);
  const [ph, setPh] = useState(6.5);
  const [submitted, setSubmitted] = useState(false);
  const [lastScore, setLastScore] = useState<number | null>(null);
  const [startTime, setStartTime] = useState(() => Date.now());
  const baseRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const assay = ASSAYS[assayIdx];

  const cycleBase = (index: number) => {
    if (submitted) return;
    setGrna((prev) =>
      prev.map((b, i) => {
        if (i !== index) return b;
        const nextIdx = (RNA_BASES.indexOf(b) + 1) % RNA_BASES.length;
        return RNA_BASES[nextIdx];
      })
    );
  };

  const handleBaseKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = Math.min(assay.targetDna.length - 1, idx + 1);
    else if (e.key === 'ArrowLeft') nextIdx = Math.max(0, idx - 1);
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = assay.targetDna.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      baseRefs.current[nextIdx]?.focus();
    }
  };

  const resetAssay = (nextIdx = assayIdx) => {
    setAssayIdx(nextIdx);
    setGrna(Array(8).fill('A'));
    setTempC(25);
    setPh(6.5);
    setSubmitted(false);
    setLastScore(null);
    setStartTime(Date.now());
  };

  const metrics = useMemo(() => {
    const baseMatches = assay.targetDna.filter((dna, idx) => COMPLEMENT[dna] === grna[idx]).length;
    const pairingPct = Math.round((baseMatches / assay.targetDna.length) * 100);

    const tempDiff = Math.abs(tempC - assay.optimalTempC);
    const denatured = tempC >= assay.denatureTempC;
    const tempFactor = denatured ? 0.1 : Math.exp(-(tempDiff * tempDiff) / 140);

    const phDiff = Math.abs(ph - assay.optimalPh);
    const phFactor = Math.exp(-(phDiff * phDiff) / 1.4);

    const yieldPct = Math.round(tempFactor * phFactor * 100);
    const seqOk = baseMatches === assay.targetDna.length;
    const yieldOk = yieldPct >= 82 && !denatured;

    return {
      baseMatches,
      pairingPct,
      yieldPct,
      denatured,
      seqOk,
      yieldOk,
    };
  }, [assay, grna, tempC, ph]);

  const handleRunAssay = () => {
    const seqScore = Math.round((metrics.baseMatches / assay.targetDna.length) * 50);
    const bioScore = Math.round((metrics.yieldPct / 100) * 50);
    const finalScore = Math.min(100, seqScore + bioScore);
    setLastScore(finalScore);
    setSubmitted(true);

    const durationSeconds = Math.max(8, Math.round((Date.now() - startTime) / 1000));
    onComplete({
      careerId: 'biotech-researcher',
      level: assay.level,
      proficiencyScore: finalScore,
      durationSeconds,
      subjectsPracticed: ['Biology', 'Chemistry'],
      summaryNote: `${assay.title} — ${metrics.baseMatches}/8 bases paired, ${metrics.yieldPct}% yield (${finalScore}%)`,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <p className="text-xs font-medium text-slate-600">CRISPR Sequence Aligner & Bioreactor</p>
            <h3 className="text-lg font-semibold text-slate-900 mt-0.5">{assay.title}</h3>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="group" aria-label="Select biotech assay">
            {ASSAYS.map((a, idx) => (
              <button
                key={a.level}
                type="button"
                aria-pressed={idx === assayIdx}
                onClick={() => resetAssay(idx)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  idx === assayIdx
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                Assay {a.level}
              </button>
            ))}
          </div>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed">{assay.description}</p>

        {/* Part 1: DNA -> gRNA Base Pair Aligner */}
        <div className="workbench-grid border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs mb-3">
            <span className="font-semibold text-slate-900">
              1. Click Guide-RNA Bases to Pair Complementarily (A↔U, T↔A, C↔G)
            </span>
            <span className="font-mono tabular-nums text-slate-600">
              {metrics.baseMatches} / 8 paired
            </span>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2" role="group" aria-label="8-base guide RNA sequence editor">
            {assay.targetDna.map((dnaBase, i) => {
              const rnaBase = grna[i];
              const isMatch = COMPLEMENT[dnaBase] === rnaBase;
              return (
                <div key={i} className="flex flex-col items-center gap-1.5">
                  <div className="w-full py-2 rounded-md bg-slate-800 text-white text-center font-mono text-sm font-semibold">
                    {dnaBase}
                  </div>
                  <div
                    className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded ${
                      isMatch ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-100 text-slate-700'
                    }`}
                    aria-hidden="true"
                  >
                    {isMatch ? '✓ OK' : '·'}
                  </div>
                  <button
                    ref={(el) => {
                      baseRefs.current[i] = el;
                    }}
                    type="button"
                    aria-label={`Position ${i + 1}, DNA ${dnaBase}, paired RNA ${rnaBase}, ${isMatch ? 'matched' : 'unpaired'}. Click to cycle base`}
                    onKeyDown={(e) => handleBaseKeyDown(e, i)}
                    onClick={() => cycleBase(i)}
                    className={`w-full py-2 rounded-md border-2 font-mono text-sm font-semibold transition-colors ${
                      isMatch
                        ? 'bg-emerald-50 border-emerald-700 text-emerald-900'
                        : 'bg-white border-slate-300 text-slate-800 hover:border-sky-700'
                    }`}
                  >
                    {rnaBase}
                  </button>
                </div>
              );
            })}
          </div>
          <p className="mt-2.5 text-[11px] text-slate-600">
            Keyboard tip: Use Left/Right arrows to step across positions 1–8 and Space or Enter to change the RNA base.
          </p>
        </div>

        {/* Part 2: Bioreactor Kinetics Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4">
          <label className="block">
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
              <span>Bioreactor Temperature</span>
              <span className="font-mono tabular-nums">{tempC} °C</span>
            </div>
            <input
              type="range"
              min={20}
              max={88}
              value={tempC}
              aria-valuetext={`${tempC} degrees Celsius`}
              onChange={(e) => { setTempC(Number(e.target.value)); setSubmitted(false); }}
              className="w-full accent-sky-700"
            />
            <div className="text-[11px] text-slate-600 mt-1">
              Denaturation threshold: {assay.denatureTempC}°C
            </div>
          </label>

          <label className="block">
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
              <span>Buffer Solution pH</span>
              <span className="font-mono tabular-nums">pH {ph.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={3.5}
              max={9.5}
              step={0.1}
              value={ph}
              aria-valuetext={`pH ${ph.toFixed(1)}`}
              onChange={(e) => { setPh(Number(e.target.value)); setSubmitted(false); }}
              className="w-full accent-sky-700"
            />
            <div className="text-[11px] text-slate-600 mt-1">
              Watch active protein yield respond to acidity
            </div>
          </label>
        </div>
      </div>

      {/* Right 35%: Assay Readouts */}
      <div className="lg:col-span-4 flex flex-col gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Dna className="w-4 h-4 text-sky-700" aria-hidden="true" />
            <h4 className="text-sm font-semibold text-slate-900">Bioreactor Telemetry</h4>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex justify-between mb-1.5">
                <span className="text-slate-600">gRNA Complementarity</span>
                <span className={`font-mono tabular-nums font-semibold ${metrics.seqOk ? 'text-emerald-800' : 'text-slate-900'}`}>
                  {metrics.pairingPct}%
                </span>
              </div>
              <div
                className="w-full h-2 bg-slate-200 rounded-full overflow-hidden"
                role="progressbar"
                aria-label="gRNA complementarity"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={metrics.pairingPct}
              >
                <div
                  className={`h-full ${metrics.seqOk ? 'bg-emerald-600' : 'bg-sky-700'}`}
                  style={{ width: `${metrics.pairingPct}%` }}
                />
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex justify-between mb-1.5">
                <span className="text-slate-600">Protein Expression Yield</span>
                <span className={`font-mono tabular-nums font-semibold ${metrics.denatured ? 'text-rose-800' : metrics.yieldOk ? 'text-emerald-800' : 'text-amber-800'}`}>
                  {metrics.denatured ? 'DENATURED' : `${metrics.yieldPct}%`}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full ${metrics.denatured ? 'bg-rose-600' : metrics.yieldOk ? 'bg-emerald-600' : 'bg-amber-600'}`}
                  style={{ width: `${metrics.yieldPct}%` }}
                />
              </div>
            </div>
          </div>

          {!submitted ? (
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={handleRunAssay}
                className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg bg-sky-700 text-white hover:bg-sky-800 transition-colors whitespace-nowrap"
              >
                Harvest & Measure Yield
              </button>
              <button
                type="button"
                onClick={() => resetAssay(assayIdx)}
                aria-label="Reset assay"
                className="p-2.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <SimResultBanner
              passed={(lastScore ?? 0) >= 85}
              headline={(lastScore ?? 0) >= 85 ? 'PASS · High-Yield Batch' : 'OPTIMIZE · Check Sequence/pH'}
              score={lastScore ?? 0}
              retryLabel="Adjust Lab"
              onRetry={() => setSubmitted(false)}
              nextLabel={assayIdx < ASSAYS.length - 1 ? 'Next Assay' : undefined}
              onNext={assayIdx < ASSAYS.length - 1 ? () => resetAssay(assayIdx + 1) : undefined}
            />
          )}

          <p className="pt-2 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
            {assay.subjectTakeaway}
          </p>
        </div>
      </div>
    </div>
  );
}
