import { useMemo, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, ClipboardCheck, FlaskConical, HeartPulse, RotateCcw } from 'lucide-react';
import type { SimulationCompletionPayload } from '../../types/career';

interface DiagnosticTest {
  id: string;
  name: string;
  costPoints: number;
  resultLabel: string;
  finding: string;
  isHighYield: boolean;
}

interface PatientCase {
  level: number;
  title: string;
  patientInfo: string;
  chiefComplaint: string;
  vitals: {
    hr: number;
    bp: string;
    spo2: number;
    tempC: number;
    respRate: number;
    ecgPattern: 'sinus-tachy' | 'kussmaul' | 'peaked-t';
  };
  tests: DiagnosticTest[];
  diagnosisOptions: { id: string; label: string; rationale: string }[];
  correctDiagnosisId: string;
  treatmentOptions: { id: string; label: string }[];
  correctTreatmentId: string;
  subjectTakeaway: string;
}

const CASES: PatientCase[] = [
  {
    level: 1,
    title: 'Case 01: Acute Respiratory Distress',
    patientInfo: 'Maya K., Age 16 · Track Athlete',
    chiefComplaint: 'Sudden wheezing, chest tightness, and shortness of breath after cold-air sprint.',
    vitals: {
      hr: 118,
      bp: '124/78',
      spo2: 89,
      tempC: 37.0,
      respRate: 28,
      ecgPattern: 'sinus-tachy',
    },
    tests: [
      {
        id: 'spirometry',
        name: 'Peak Expiratory Flow / Spirometry',
        costPoints: 1,
        resultLabel: 'FEV1/FVC: 54% (Normal > 80%)',
        finding: 'Severe reversible airway obstruction indicating bronchospasm.',
        isHighYield: true,
      },
      {
        id: 'abg',
        name: 'Arterial Blood Gas (ABG)',
        costPoints: 1,
        resultLabel: 'pH 7.47 · PaO2 62 mmHg · PaCO2 31 mmHg',
        finding: 'Mild hypoxemia with early hyperventilation.',
        isHighYield: true,
      },
      {
        id: 'troponin',
        name: 'Cardiac Troponin I',
        costPoints: 1,
        resultLabel: '< 0.01 ng/mL (Normal)',
        finding: 'No myocardial injury detected.',
        isHighYield: false,
      },
      {
        id: 'xray',
        name: 'Chest X-Ray',
        costPoints: 1,
        resultLabel: 'Hyperinflated lung fields, no consolidation',
        finding: 'Rules out bacterial pneumonia or pneumothorax.',
        isHighYield: true,
      },
    ],
    diagnosisOptions: [
      { id: 'asthma', label: 'Acute Asthma Exacerbation', rationale: 'Wheezing, low SpO2, reduced FEV1/FVC without fever.' },
      { id: 'pneumonia', label: 'Bacterial Pneumonia', rationale: 'Typically presents with high fever and localized lung opacity.' },
      { id: 'mi', label: 'Acute Myocardial Infarction', rationale: 'Troponin negative and athlete age profile makes this unlikely.' },
    ],
    correctDiagnosisId: 'asthma',
    treatmentOptions: [
      { id: 'albuterol', label: 'Nebulized Albuterol (β2-agonist) + Supplemental O2' },
      { id: 'antibiotic', label: 'Broad-Spectrum Oral Antibiotics Only' },
      { id: 'aspirin', label: 'High-Dose Aspirin + Beta-Blocker' },
    ],
    correctTreatmentId: 'albuterol',
    subjectTakeaway: 'Biology (Alveolar gas exchange & bronchodilation) + Chemistry (Hemoglobin O2 saturation curve).',
  },
  {
    level: 2,
    title: 'Case 02: Metabolic Emergency',
    patientInfo: 'Liam R., Age 19 · College Freshman',
    chiefComplaint: 'Deep rapid breathing, fruity breath odor, extreme thirst, and nausea over 18 hours.',
    vitals: {
      hr: 126,
      bp: '96/62',
      spo2: 98,
      tempC: 37.3,
      respRate: 30,
      ecgPattern: 'kussmaul',
    },
    tests: [
      {
        id: 'glucose',
        name: 'Stat Blood Glucose & Ketones',
        costPoints: 1,
        resultLabel: 'Glucose: 465 mg/dL · β-Hydroxybutyrate: 5.8 mmol/L',
        finding: 'Marked hyperglycemia with severe ketone accumulation.',
        isHighYield: true,
      },
      {
        id: 'bmp',
        name: 'Basic Metabolic Panel (pH & HCO3⁻)',
        costPoints: 1,
        resultLabel: 'Blood pH: 7.14 · HCO3⁻: 9 mEq/L · Anion Gap: 24',
        finding: 'High-anion-gap metabolic acidosis depleting bicarbonate buffer.',
        isHighYield: true,
      },
      {
        id: 'strep',
        name: 'Rapid Throat Swab',
        costPoints: 1,
        resultLabel: 'Negative',
        finding: 'No streptococcal pharyngitis.',
        isHighYield: false,
      },
      {
        id: 'urinalysis',
        name: 'Urinalysis',
        costPoints: 1,
        resultLabel: '4+ Glucose · 3+ Ketones',
        finding: 'Renal threshold exceeded; ketonuria confirmed.',
        isHighYield: true,
      },
    ],
    diagnosisOptions: [
      { id: 'dka', label: 'Diabetic Ketoacidosis (DKA)', rationale: 'Acidic blood pH (7.14), depleted HCO3⁻ buffer, high glucose & ketones.' },
      { id: 'sepsis', label: 'Viral Gastroenteritis', rationale: 'Does not explain pH 7.14 metabolic acidosis or 465 mg/dL glucose.' },
      { id: 'hypoglycemia', label: 'Insulin-Induced Hypoglycemia', rationale: 'Glucose is severely elevated, not low.' },
    ],
    correctDiagnosisId: 'dka',
    treatmentOptions: [
      { id: 'iv-insulin', label: 'IV Normal Saline Fluids + Controlled IV Insulin + Potassium Monitoring' },
      { id: 'dextrose', label: 'Immediate IV Dextrose Bolus' },
      { id: 'oral-water', label: 'Oral Water + Send Home to Rest' },
    ],
    correctTreatmentId: 'iv-insulin',
    subjectTakeaway: 'Chemistry (Bicarbonate pH buffer equilibrium) + Biology (Insulin cellular glucose uptake).',
  },
  {
    level: 3,
    title: 'Case 03: Cardiac Conduction Alert',
    patientInfo: 'Elena V., Age 42 · Renal Clinic Patient',
    chiefComplaint: 'Muscle weakness, tingling fingers, and irregular palpitations after missed dialysis.',
    vitals: {
      hr: 54,
      bp: '108/68',
      spo2: 96,
      tempC: 36.8,
      respRate: 18,
      ecgPattern: 'peaked-t',
    },
    tests: [
      {
        id: 'electrolytes',
        name: 'Serum Electrolyte Panel',
        costPoints: 1,
        resultLabel: 'K⁺: 6.9 mEq/L (Normal 3.5–5.0) · Creatinine: 4.8 mg/dL',
        finding: 'Critical hyperkalemia altering cardiac membrane resting potential.',
        isHighYield: true,
      },
      {
        id: 'ecg12',
        name: '12-Lead ECG Interpretation',
        costPoints: 1,
        resultLabel: 'Tall peaked T-waves · Widened QRS complex',
        finding: 'Classic repolarization shift from elevated extracellular K⁺.',
        isHighYield: true,
      },
      {
        id: 'liver',
        name: 'Liver Function Panel',
        costPoints: 1,
        resultLabel: 'AST/ALT within normal range',
        finding: 'Normal hepatic enzymes.',
        isHighYield: false,
      },
      {
        id: 'bnp',
        name: 'D-Dimer Assay',
        costPoints: 1,
        resultLabel: 'Normal (< 0.4 μg/mL)',
        finding: 'Pulmonary embolism unlikely.',
        isHighYield: false,
      },
    ],
    diagnosisOptions: [
      { id: 'hyperkalemia', label: 'Severe Hyperkalemia (Cardiac Membrane Risk)', rationale: 'K⁺ 6.9 mEq/L + peaked T-waves disrupts cardiac action potentials.' },
      { id: 'hypokalemia', label: 'Hypokalemia', rationale: 'Potassium is dangerously elevated, not low.' },
      { id: 'pe', label: 'Pulmonary Embolism', rationale: 'D-dimer is normal and SpO2 is 96%.' },
    ],
    correctDiagnosisId: 'hyperkalemia',
    treatmentOptions: [
      { id: 'calcium-gluconate', label: 'IV Calcium Gluconate (stabilize myocardium) + Insulin/Glucose K⁺ shift' },
      { id: 'potassium-iv', label: 'IV Potassium Chloride Infusion' },
      { id: 'nsaids', label: 'Oral Ibuprofen for Muscle Weakness' },
    ],
    correctTreatmentId: 'calcium-gluconate',
    subjectTakeaway: 'Biology (Nernst membrane action potential) + Chemistry (Ion concentration gradients).',
  },
];

interface DoctorSimProps {
  onComplete: (payload: SimulationCompletionPayload) => void;
  initialLevel?: number;
}

export default function DoctorSim({ onComplete, initialLevel = 1 }: DoctorSimProps) {
  const [caseIdx, setCaseIdx] = useState(Math.min(CASES.length - 1, Math.max(0, initialLevel - 1)));
  const [orderedTests, setOrderedTests] = useState<string[]>([]);
  const [selectedDiag, setSelectedDiag] = useState<string>('');
  const [selectedTreat, setSelectedTreat] = useState<string>('');
  const [submitted, setSubmitted] = useState(false);
  const [startTime, setStartTime] = useState(() => Date.now());
  const [lastScore, setLastScore] = useState<number | null>(null);

  const activeCase = CASES[caseIdx];
  const maxTestBudget = 3;

  const ecgPath = useMemo(() => {
    if (activeCase.vitals.ecgPattern === 'peaked-t') {
      return 'M 0 40 L 28 40 L 34 36 L 40 40 L 50 40 L 54 46 L 60 10 L 66 48 L 74 40 L 86 12 L 96 40 L 140 40 L 168 40 L 174 36 L 180 40 L 190 40 L 194 46 L 200 10 L 206 48 L 214 40 L 226 12 L 236 40 L 280 40';
    }
    if (activeCase.vitals.ecgPattern === 'sinus-tachy') {
      return 'M 0 40 L 16 40 L 20 35 L 24 40 L 30 40 L 33 44 L 37 12 L 41 46 L 46 40 L 54 32 L 62 40 L 80 40 L 96 40 L 100 35 L 104 40 L 110 40 L 113 44 L 117 12 L 121 46 L 126 40 L 134 32 L 142 40 L 160 40 L 176 40 L 180 35 L 184 40 L 190 40 L 193 44 L 197 12 L 201 46 L 206 40 L 214 32 L 222 40 L 280 40';
    }
    return 'M 0 40 L 22 40 L 26 35 L 30 40 L 36 40 L 39 45 L 43 10 L 47 47 L 52 40 L 62 31 L 72 40 L 110 40 L 132 40 L 136 35 L 140 40 L 146 40 L 149 45 L 153 10 L 157 47 L 162 40 L 172 31 L 182 40 L 220 40 L 280 40';
  }, [activeCase.vitals.ecgPattern]);

  const toggleTest = (testId: string) => {
    if (submitted) return;
    if (orderedTests.includes(testId)) {
      setOrderedTests((prev) => prev.filter((id) => id !== testId));
      return;
    }
    if (orderedTests.length >= maxTestBudget) return;
    setOrderedTests((prev) => [...prev, testId]);
  };

  const resetCase = (nextIdx = caseIdx) => {
    setCaseIdx(nextIdx);
    setOrderedTests([]);
    setSelectedDiag('');
    setSelectedTreat('');
    setSubmitted(false);
    setLastScore(null);
    setStartTime(Date.now());
  };

  const handleEvaluate = () => {
    if (!selectedDiag || !selectedTreat) return;
    const diagCorrect = selectedDiag === activeCase.correctDiagnosisId;
    const treatCorrect = selectedTreat === activeCase.correctTreatmentId;

    const highYieldCount = activeCase.tests.filter(
      (t) => t.isHighYield && orderedTests.includes(t.id)
    ).length;
    const totalHighYield = activeCase.tests.filter((t) => t.isHighYield).length;
    const unnecessaryCount = activeCase.tests.filter(
      (t) => !t.isHighYield && orderedTests.includes(t.id)
    ).length;

    const labScore = Math.max(
      0,
      Math.round((highYieldCount / Math.max(1, totalHighYield)) * 30 - unnecessaryCount * 8)
    );
    const score = Math.min(
      100,
      (diagCorrect ? 40 : 8) + (treatCorrect ? 30 : 5) + labScore
    );

    setLastScore(score);
    setSubmitted(true);

    const durationSeconds = Math.max(10, Math.round((Date.now() - startTime) / 1000));
    onComplete({
      careerId: 'doctor',
      level: activeCase.level,
      proficiencyScore: score,
      durationSeconds,
      subjectsPracticed: ['Biology', 'Chemistry'],
      summaryNote: `${activeCase.title} — ${diagCorrect && treatCorrect ? 'Accurate diagnosis & protocol' : 'Needs clinical review'} (${score}%)`,
    });
  };

  const diagCorrect = selectedDiag === activeCase.correctDiagnosisId;
  const treatCorrect = selectedTreat === activeCase.correctTreatmentId;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left 65%: Interactive Clinical Stage */}
      <div className="lg:col-span-8 flex flex-col gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs font-medium text-slate-500">
                {activeCase.patientInfo}
              </p>
              <h3 className="text-lg font-semibold text-slate-900 mt-0.5">
                {activeCase.title}
              </h3>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {CASES.map((c, idx) => (
                <button
                  key={c.level}
                  type="button"
                  onClick={() => resetCase(idx)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    idx === caseIdx
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Case {c.level}
                </button>
              ))}
            </div>
          </div>

          <p className="text-sm text-slate-700 mt-4 leading-relaxed">
            <span className="font-semibold text-slate-900">Presenting Complaint: </span>
            {activeCase.chiefComplaint}
          </p>

          {/* Live Vitals Monitor */}
          <div className="mt-4 bg-slate-900 text-slate-100 rounded-lg p-4 border border-slate-800">
            <div className="flex items-center justify-between gap-4 mb-3">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                <HeartPulse className="w-4 h-4 text-sky-400" />
                <span>Live Telemetry Strip</span>
              </div>
              <span className="text-xs font-mono text-emerald-400">
                LEAD II · 25 mm/s
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-6 bg-slate-950 rounded-md p-3 border border-slate-800">
                <svg viewBox="0 0 280 65" className="w-full h-16" aria-label="Patient ECG trace">
                  <path
                    d={ecgPath}
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="md:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <div className="text-xs text-slate-400">Heart Rate</div>
                  <div className="text-lg font-mono font-semibold tabular-nums text-white">
                    {activeCase.vitals.hr} <span className="text-xs font-normal text-slate-400">bpm</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Blood Pressure</div>
                  <div className="text-lg font-mono font-semibold tabular-nums text-white">
                    {activeCase.vitals.bp}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Oxygen (SpO2)</div>
                  <div
                    className={`text-lg font-mono font-semibold tabular-nums ${
                      activeCase.vitals.spo2 < 92 ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  >
                    {activeCase.vitals.spo2}%
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Resp Rate</div>
                  <div className="text-sm font-mono font-semibold tabular-nums text-slate-200">
                    {activeCase.vitals.respRate} /min
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Temp</div>
                  <div className="text-sm font-mono font-semibold tabular-nums text-slate-200">
                    {activeCase.vitals.tempC.toFixed(1)} °C
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Step 1: Order Targeted Lab Tests */}
          <div className="mt-5">
            <div className="flex items-center justify-between gap-3 mb-2.5">
              <div className="flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-sky-600" />
                <h4 className="text-sm font-semibold text-slate-900">
                  1. Order Diagnostic Tests
                </h4>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-600">
                {orderedTests.length} / {maxTestBudget} tests ordered
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeCase.tests.map((test) => {
                const isOrdered = orderedTests.includes(test.id);
                const disabled = !isOrdered && orderedTests.length >= maxTestBudget;
                return (
                  <button
                    key={test.id}
                    type="button"
                    disabled={disabled || submitted}
                    onClick={() => toggleTest(test.id)}
                    className={`text-left p-3.5 rounded-lg border transition-colors ${
                      isOrdered
                        ? 'bg-sky-50 border-sky-300'
                        : disabled
                        ? 'bg-slate-50 border-slate-200 opacity-55 cursor-not-allowed'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900">
                        {test.name}
                      </span>
                      <span className="text-xs font-mono text-slate-500 whitespace-nowrap shrink-0">
                        {isOrdered ? 'Ordered' : 'Select'}
                      </span>
                    </div>
                    {isOrdered ? (
                      <div className="mt-2 pt-2 border-t border-sky-200">
                        <p className="text-xs font-mono font-medium text-sky-900">
                          {test.resultLabel}
                        </p>
                        <p className="text-xs text-slate-600 mt-1">{test.finding}</p>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 mt-1">
                        Click to run diagnostic assay
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Right 35%: Decision & Clinical Plan Deck */}
      <div className="lg:col-span-4 flex flex-col gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-sky-600" />
            <h4 className="text-sm font-semibold text-slate-900">
              2. Clinical Diagnosis & Treatment
            </h4>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-600">
              Primary Diagnosis
            </label>
            {activeCase.diagnosisOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={submitted}
                onClick={() => setSelectedDiag(opt.id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${
                  selectedDiag === opt.id
                    ? 'border-sky-600 bg-sky-50 text-slate-900 font-medium'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="block text-xs font-medium text-slate-600">
              Treatment Protocol
            </label>
            {activeCase.treatmentOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={submitted}
                onClick={() => setSelectedTreat(opt.id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${
                  selectedTreat === opt.id
                    ? 'border-sky-600 bg-sky-50 text-slate-900 font-medium'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {!submitted ? (
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={!selectedDiag || !selectedTreat}
                onClick={handleEvaluate}
                className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                Confirm Diagnosis & Treat
              </button>
              <button
                type="button"
                onClick={() => resetCase(caseIdx)}
                aria-label="Reset case"
                className="p-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div
              className={`p-4 rounded-lg border ${
                diagCorrect && treatCorrect
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-amber-50 border-amber-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {diagCorrect && treatCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-700" />
                  )}
                  <span className="text-sm font-semibold text-slate-900">
                    {diagCorrect && treatCorrect ? 'PASS · Clinical Accuracy' : 'REVIEW · Check Findings'}
                  </span>
                </div>
                <span className="text-sm font-mono font-semibold tabular-nums text-slate-900">
                  {lastScore}%
                </span>
              </div>
              <p className="text-xs text-slate-700 mt-2 leading-relaxed">
                {activeCase.diagnosisOptions.find((d) => d.id === activeCase.correctDiagnosisId)?.rationale}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => resetCase(caseIdx)}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  Retry Case
                </button>
                {caseIdx < CASES.length - 1 && (
                  <button
                    type="button"
                    onClick={() => resetCase(caseIdx + 1)}
                    className="px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap"
                  >
                    Next Case
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 flex items-start gap-2">
            <Activity className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <span>{activeCase.subjectTakeaway}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
