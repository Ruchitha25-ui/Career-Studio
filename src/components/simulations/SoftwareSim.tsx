import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Code2, Play, RotateCcw, StepForward } from 'lucide-react';
import type { SimulationCompletionPayload } from '../../types/career';

interface CodeBugTask {
  level: number;
  title: string;
  description: string;
  lines: string[];
  bugLineIndex: number;
  traceSteps: { line: number; vars: Record<string, string>; note: string }[];
  patchOptions: { id: string; code: string; isCorrect: boolean; explanation: string }[];
  testCases: { name: string; input: string; expected: string; buggyOutput: string }[];
  subjectTakeaway: string;
}

const TASKS: CodeBugTask[] = [
  {
    level: 1,
    title: 'Ticket 01: API Rate-Limiter Boundary',
    description:
      'Users are allowed at most 5 requests per minute. Currently, the limiter blocks the 5th valid request and fails boundary tests.',
    lines: [
      'function canSendRequest(count, maxLimit) {',
      '  if (count < 0 || maxLimit <= 0) return false;',
      '  if (count >= maxLimit - 1) {',
      '    return false;',
      '  }',
      '  return true;',
      '}',
    ],
    bugLineIndex: 2,
    traceSteps: [
      { line: 0, vars: { count: '4', maxLimit: '5' }, note: '4 requests sent so far; 5th request arrives.' },
      { line: 1, vars: { count: '4', maxLimit: '5' }, note: 'Guard check passes (valid positive numbers).' },
      { line: 2, vars: { count: '4', 'maxLimit - 1': '4' }, note: 'BUG: 4 >= 4 evaluates true, rejecting valid 5th request!' },
      { line: 3, vars: { return: 'false' }, note: 'Prematurely denied.' },
    ],
    patchOptions: [
      {
        id: 'opt-a',
        code: 'if (count >= maxLimit) {',
        isCorrect: true,
        explanation: 'Allows counts 0, 1, 2, 3, 4 (5 total requests) and blocks starting at count === 5.',
      },
      {
        id: 'opt-b',
        code: 'if (count > maxLimit) {',
        isCorrect: false,
        explanation: 'Off by one in the opposite direction: allows 6 requests instead of 5.',
      },
      {
        id: 'opt-c',
        code: 'if (count == maxLimit) {',
        isCorrect: false,
        explanation: 'Fails if count ever exceeds maxLimit.',
      },
    ],
    testCases: [
      { name: 'First request (count=0, max=5)', input: '(0, 5)', expected: 'true', buggyOutput: 'true' },
      { name: 'Fifth request (count=4, max=5)', input: '(4, 5)', expected: 'true', buggyOutput: 'false' },
      { name: 'Over limit (count=5, max=5)', input: '(5, 5)', expected: 'false', buggyOutput: 'false' },
      { name: 'Single cap (count=0, max=1)', input: '(0, 1)', expected: 'true', buggyOutput: 'false' },
    ],
    subjectTakeaway: 'Computer Science (Conditionals & Unit Testing) + Discrete Math (Strict vs inclusive inequalities).',
  },
  {
    level: 2,
    title: 'Ticket 02: Binary Search Last-Element Miss',
    description:
      'Sorted array lookup fails whenever the target sits at the final index or in a 1-element array.',
    lines: [
      'function binarySearch(arr, target) {',
      '  let low = 0, high = arr.length - 1;',
      '  while (low < high) {',
      '    const mid = Math.floor((low + high) / 2);',
      '    if (arr[mid] === target) return mid;',
      '    if (arr[mid] < target) low = mid + 1; else high = mid - 1;',
      '  }',
      '  return -1;',
      '}',
    ],
    bugLineIndex: 2,
    traceSteps: [
      { line: 1, vars: { low: '0', high: '0', target: '42' }, note: 'arr = [42], length = 1.' },
      { line: 2, vars: { low: '0', high: '0' }, note: 'BUG: while (0 < 0) is false immediately, skipping index 0!' },
      { line: 7, vars: { return: '-1' }, note: 'Returns -1 even though 42 is in the array.' },
    ],
    patchOptions: [
      {
        id: 'opt-a',
        code: 'while (low <= high) {',
        isCorrect: true,
        explanation: 'Checks the final single-element window when low === high.',
      },
      {
        id: 'opt-b',
        code: 'while (low != high) {',
        isCorrect: false,
        explanation: 'Still skips single-element window and risks infinite loop if low > high.',
      },
      {
        id: 'opt-c',
        code: 'let low = 0, high = arr.length;',
        isCorrect: false,
        explanation: 'Can read out-of-bounds arr[arr.length] when target is larger than max.',
      },
    ],
    testCases: [
      { name: 'Single element found', input: '([42], 42)', expected: '0', buggyOutput: '-1' },
      { name: 'Middle element', input: '([2, 5, 9], 5)', expected: '1', buggyOutput: '1' },
      { name: 'Last element', input: '([2, 5, 9], 9)', expected: '2', buggyOutput: '-1' },
      { name: 'Missing target', input: '([2, 5, 9], 7)', expected: '-1', buggyOutput: '-1' },
    ],
    subjectTakeaway: 'Computer Science (O(log n) Binary Search & Loop Invariants) + Mathematics (Interval convergence).',
  },
  {
    level: 3,
    title: 'Ticket 03: Priority Scheduler Starvation',
    description:
      'Urgent tasks should run before normal tasks unless a normal task has waited > 3 cycles (aging). Boolean precedence is inverted.',
    lines: [
      'function shouldRunUrgent(hasUrgent, normalWait, maxWait) {',
      '  if (!hasUrgent) return false;',
      '  if (normalWait <= maxWait || hasUrgent) {',
      '    return true;',
      '  }',
      '  return false;',
      '}',
    ],
    bugLineIndex: 2,
    traceSteps: [
      { line: 1, vars: { hasUrgent: 'true', normalWait: '6', maxWait: '3' }, note: 'Normal task starved for 6 cycles.' },
      { line: 2, vars: { 'normalWait <= maxWait': 'false', hasUrgent: 'true' }, note: 'BUG: || hasUrgent always forces true, starving normal tasks forever!' },
      { line: 3, vars: { return: 'true' }, note: 'Normal task never runs.' },
    ],
    patchOptions: [
      {
        id: 'opt-a',
        code: 'if (normalWait <= maxWait && hasUrgent) {',
        isCorrect: true,
        explanation: 'Runs urgent tasks only while normal tasks have not exceeded maxWait.',
      },
      {
        id: 'opt-b',
        code: 'if (normalWait >= maxWait || !hasUrgent) {',
        isCorrect: false,
        explanation: 'Runs urgent task precisely when normal task is starving.',
      },
      {
        id: 'opt-c',
        code: 'if (normalWait < 0 && hasUrgent) {',
        isCorrect: false,
        explanation: 'Wait count is non-negative so urgent tasks would never run.',
      },
    ],
    testCases: [
      { name: 'Urgent, normal wait 1', input: '(true, 1, 3)', expected: 'true', buggyOutput: 'true' },
      { name: 'Urgent, normal starved (wait 5)', input: '(true, 5, 3)', expected: 'false', buggyOutput: 'true' },
      { name: 'No urgent tasks', input: '(false, 1, 3)', expected: 'false', buggyOutput: 'false' },
      { name: 'Boundary wait === maxWait', input: '(true, 3, 3)', expected: 'true', buggyOutput: 'true' },
    ],
    subjectTakeaway: 'Discrete Math (Boolean Logic & De Morgan laws) + Computer Science (OS Queue Scheduling).',
  },
];

interface SoftwareSimProps {
  onComplete: (payload: SimulationCompletionPayload) => void;
  initialLevel?: number;
}

export default function SoftwareSim({ onComplete, initialLevel = 1 }: SoftwareSimProps) {
  const [taskIdx, setTaskIdx] = useState(Math.min(TASKS.length - 1, Math.max(0, initialLevel - 1)));
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedPatch, setSelectedPatch] = useState<string>('');
  const [submitted, setSubmitted] = useState(false);
  const [lastScore, setLastScore] = useState<number | null>(null);
  const [startTime, setStartTime] = useState(() => Date.now());

  const task = TASKS[taskIdx];
  const trace = task.traceSteps[Math.min(stepIdx, task.traceSteps.length - 1)];

  const resetTask = (nextIdx = taskIdx) => {
    setTaskIdx(nextIdx);
    setStepIdx(0);
    setSelectedPatch('');
    setSubmitted(false);
    setLastScore(null);
    setStartTime(Date.now());
  };

  const handleRunTests = () => {
    if (!selectedPatch) return;
    const chosen = task.patchOptions.find((p) => p.id === selectedPatch);
    const traceBonus = stepIdx >= task.traceSteps.length - 1 ? 15 : 5;
    const score = chosen?.isCorrect ? Math.min(100, 85 + traceBonus) : 35;

    setLastScore(score);
    setSubmitted(true);
    const durationSeconds = Math.max(8, Math.round((Date.now() - startTime) / 1000));

    onComplete({
      careerId: 'software-engineer',
      level: task.level,
      proficiencyScore: score,
      durationSeconds,
      subjectsPracticed: ['Computer Science', 'Mathematics'],
      summaryNote: `${task.title} — ${chosen?.isCorrect ? 'All 4 unit tests passing' : 'Failing boundary tests'} (${score}%)`,
    });
  };

  const chosenOption = task.patchOptions.find((p) => p.id === selectedPatch);
  const passedAll = submitted && Boolean(chosenOption?.isCorrect);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <p className="text-xs font-medium text-slate-500">Interactive Debugger & Test Runner</p>
            <h3 className="text-lg font-semibold text-slate-900 mt-0.5">{task.title}</h3>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {TASKS.map((t, idx) => (
              <button
                key={t.level}
                type="button"
                onClick={() => resetTask(idx)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  idx === taskIdx
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Ticket {t.level}
              </button>
            ))}
          </div>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed">{task.description}</p>

        {/* Interactive Code Execution Panel */}
        <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 bg-slate-950 border-b border-slate-800">
            <span className="text-xs font-mono text-slate-300 flex items-center gap-2">
              <Code2 className="w-3.5 h-3.5 text-sky-400" />
              execution-trace.ts
            </span>
            <button
              type="button"
              onClick={() => setStepIdx((prev) => (prev + 1) % task.traceSteps.length)}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded bg-slate-800 text-slate-100 hover:bg-slate-700 transition-colors"
            >
              <StepForward className="w-3.5 h-3.5" />
              Step Execution ({stepIdx + 1}/{task.traceSteps.length})
            </button>
          </div>

          <div className="p-4 font-mono text-xs sm:text-sm space-y-1 overflow-x-auto">
            {task.lines.map((lineText, idx) => {
              const isActive = trace.line === idx;
              const isBugLine = idx === task.bugLineIndex;
              const displayLine =
                isBugLine && chosenOption ? `  ${chosenOption.code}` : lineText;
              return (
                <div
                  key={idx}
                  className={`flex items-center gap-3 px-2.5 py-1 rounded ${
                    isActive
                      ? 'bg-sky-500/20 text-white'
                      : isBugLine && submitted && chosenOption?.isCorrect
                      ? 'bg-emerald-500/15 text-emerald-200'
                      : 'text-slate-300'
                  }`}
                >
                  <span className="w-5 text-right text-slate-500 select-none tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="whitespace-pre">{displayLine}</span>
                  {isBugLine && (
                    <span className="ml-auto text-[11px] font-sans px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 shrink-0">
                      {chosenOption ? 'Patched' : 'Suspect line'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Live Watch Table */}
          <div className="px-4 py-3 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
              {Object.entries(trace.vars).map(([k, v]) => (
                <div key={k} className="text-slate-300">
                  <span className="text-slate-500">{k}: </span>
                  <span className="text-sky-300 font-semibold">{v}</span>
                </div>
              ))}
            </div>
            <span className="text-xs text-slate-400">{trace.note}</span>
          </div>
        </div>

        {/* Unit Tests Matrix */}
        <div>
          <h4 className="text-xs font-semibold text-slate-700 mb-2">Automated Unit Test Suite</h4>
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2 px-3 font-medium">Test Case</th>
                  <th className="py-2 px-3 font-medium">Input</th>
                  <th className="py-2 px-3 font-medium">Expected</th>
                  <th className="py-2 px-3 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {task.testCases.map((tc) => {
                  const isPassing = passedAll || tc.expected === tc.buggyOutput;
                  return (
                    <tr key={tc.name} className="bg-white">
                      <td className="py-2 px-3 text-slate-800 font-medium">{tc.name}</td>
                      <td className="py-2 px-3 font-mono text-slate-600">{tc.input}</td>
                      <td className="py-2 px-3 font-mono text-slate-800">{tc.expected}</td>
                      <td className="py-2 px-3 text-right font-mono font-semibold">
                        {submitted ? (
                          isPassing ? (
                            <span className="text-emerald-700">PASS</span>
                          ) : (
                            <span className="text-rose-700">FAIL (got {tc.buggyOutput})</span>
                          )
                        ) : (
                          <span className="text-slate-400">
                            {tc.expected === tc.buggyOutput ? 'OK' : 'FAILING'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Right 35%: Patch Selector */}
      <div className="lg:col-span-4 flex flex-col gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
          <h4 className="text-sm font-semibold text-slate-900">
            Select Patch for Line {task.bugLineIndex + 1}
          </h4>

          <div className="space-y-2.5">
            {task.patchOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={submitted}
                onClick={() => setSelectedPatch(opt.id)}
                className={`w-full text-left p-3 rounded-lg border font-mono text-xs transition-colors ${
                  selectedPatch === opt.id
                    ? 'border-sky-600 bg-sky-50 text-slate-900'
                    : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                }`}
              >
                {opt.code}
              </button>
            ))}
          </div>

          {!submitted ? (
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={!selectedPatch}
                onClick={handleRunTests}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-45 transition-colors whitespace-nowrap"
              >
                <Play className="w-4 h-4" />
                Run Test Suite
              </button>
              <button
                type="button"
                onClick={() => resetTask(taskIdx)}
                aria-label="Reset task"
                className="p-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div
              className={`p-4 rounded-lg border ${
                passedAll
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-amber-50 border-amber-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {passedAll ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-700" />
                  )}
                  <span className="text-sm font-semibold text-slate-900">
                    {passedAll ? 'PASS · All Tests Green' : 'FAIL · Edge Case Broken'}
                  </span>
                </div>
                <span className="text-sm font-mono font-semibold tabular-nums">{lastScore}%</span>
              </div>
              <p className="text-xs text-slate-700 mt-2 leading-relaxed">
                {chosenOption?.explanation}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => resetTask(taskIdx)}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                >
                  Retry
                </button>
                {taskIdx < TASKS.length - 1 && (
                  <button
                    type="button"
                    onClick={() => resetTask(taskIdx + 1)}
                    className="px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800"
                  >
                    Next Ticket
                  </button>
                )}
              </div>
            </div>
          )}

          <p className="pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
            {task.subjectTakeaway}
          </p>
        </div>
      </div>
    </div>
  );
}
