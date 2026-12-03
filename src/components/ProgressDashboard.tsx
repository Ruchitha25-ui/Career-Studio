import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Compass, Download, TrendingUp, Upload, UserCheck } from 'lucide-react';
import { getCareerById, SKILL_PILLAR_LABELS } from '../data/careers';
import { useAccessibility } from '../context/AccessibilityContext';
import { useStudent } from '../context/StudentContext';
import type { CareerId, SchoolSubject } from '../types/career';
import {
  ALL_SKILL_PILLARS,
  ALL_SUBJECTS,
  computeCareerMatches,
  computeSkillProficiency,
  computeSubjectMetrics,
} from '../utils/alignment';

interface ProgressDashboardProps {
  onSelectCareer: (careerId: CareerId) => void;
  onOpenAccount: () => void;
}

export default function ProgressDashboard({
  onSelectCareer,
  onOpenAccount,
}: ProgressDashboardProps) {
  const {
    user,
    isAuthenticated,
    attempts,
    careerStats,
    guestFavoriteSubjects,
    updateProfile,
    exportProgressJson,
    importBackupAttempts,
  } = useStudent();
  const { announce } = useAccessibility();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importStatus, setImportStatus] = useState<string>('');
  const [sectionFilter, setSectionFilter] = useState<'all' | 'match' | 'history'>('all');

  const favoriteSubjects = user?.favoriteSubjects ?? guestFavoriteSubjects;

  const toggleFavoriteSubject = async (subj: SchoolSubject) => {
    const isAdding = !favoriteSubjects.includes(subj);
    const next = isAdding
      ? [...favoriteSubjects, subj]
      : favoriteSubjects.filter((s) => s !== subj);
    await updateProfile({ favoriteSubjects: next });
    announce(`${subj} ${isAdding ? 'added to' : 'removed from'} favorite subjects`);
  };

  const sortedAttempts = useMemo(
    () => [...attempts].sort((a, b) => a.completedAt.localeCompare(b.completedAt)),
    [attempts]
  );

  const skillProficiency = useMemo(
    () => computeSkillProficiency(attempts),
    [attempts]
  );

  const subjectMetrics = useMemo(
    () => computeSubjectMetrics(attempts, favoriteSubjects),
    [attempts, favoriteSubjects]
  );

  const matches = useMemo(
    () => computeCareerMatches(attempts, careerStats, favoriteSubjects),
    [attempts, careerStats, favoriteSubjects]
  );

  const avgProficiency = useMemo(() => {
    if (attempts.length === 0) return 0;
    return Math.round(
      attempts.reduce((sum, a) => sum + a.proficiencyScore, 0) / attempts.length
    );
  }, [attempts]);

  const avgInterest = useMemo(() => {
    if (attempts.length === 0) return '0.0';
    return (
      attempts.reduce((sum, a) => sum + a.interestRating, 0) / attempts.length
    ).toFixed(1);
  }, [attempts]);

  const strongestSubject = useMemo(() => {
    const practiced = ALL_SUBJECTS.filter((s) => subjectMetrics[s].sessions > 0);
    if (practiced.length === 0) return favoriteSubjects[0] || 'Physics';
    return practiced.sort(
      (a, b) => subjectMetrics[b].proficiency - subjectMetrics[a].proficiency
    )[0];
  }, [subjectMetrics, favoriteSubjects]);

  const handleExport = () => {
    const blob = new Blob([exportProgressJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `career-studio-progress-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = await importBackupAttempts(text);
    setImportStatus(
      res.ok ? `Imported ${res.count} session(s) successfully.` : res.error || 'Import failed.'
    );
    e.target.value = '';
  };

  const recentAttempts = useMemo(() => sortedAttempts.slice(-14), [sortedAttempts]);

  const chartPoints = useMemo(() => {
    if (recentAttempts.length === 0) return [];
    const width = 560;
    const padX = 36;
    const usableW = width - padX * 2;
    return recentAttempts.map((att, idx) => {
      const x =
        recentAttempts.length === 1
          ? padX + usableW / 2
          : padX + (idx / (recentAttempts.length - 1)) * usableW;
      const yProf = 165 - (att.proficiencyScore / 100) * 135;
      const yInt = 165 - ((att.interestRating / 5) * 100 / 100) * 135;
      const careerTitle = getCareerById(att.careerId)?.title || att.careerId;
      return {
        id: att.id,
        x,
        yProf,
        yInt,
        score: att.proficiencyScore,
        rating: att.interestRating,
        careerTitle,
      };
    });
  }, [recentAttempts]);

  const profPolyline = chartPoints.map((p) => `${p.x},${p.yProf}`).join(' ');
  const intPolyline = chartPoints.map((p) => `${p.x},${p.yInt}`).join(' ');

  return (
    <div className="space-y-8">
      {/* Header & Quick Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-sky-800">
            {isAuthenticated && user
              ? `Saved to Account · ${user.displayName} (Grade ${user.gradeLevel})`
              : 'Guest Session (Sign in to save permanently)'}
          </p>
          <h1 className="text-2xl font-bold text-slate-900 mt-0.5">
            My Progress & Career Match
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="group" aria-label="Progress view filter">
            {[
              { id: 'all', label: 'Everything' },
              { id: 'match', label: 'Career Matches' },
              { id: 'history', label: 'Charts & History' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={sectionFilter === tab.id}
                onClick={() => setSectionFilter(tab.id as 'all' | 'match' | 'history')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  sectionFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            Import
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            aria-label="Import progress JSON backup"
            onChange={handleImportFile}
            className="hidden"
          />
          {!isAuthenticated && (
            <button
              type="button"
              onClick={onOpenAccount}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-sky-700 text-white rounded-lg hover:bg-sky-800 whitespace-nowrap"
            >
              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Link to Account
            </button>
          )}
        </div>
      </div>

      {importStatus && (
        <div role="status" aria-live="polite" className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800">
          {importStatus}
        </div>
      )}

      {!isAuthenticated && (
        <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-sky-900 leading-relaxed">
            Create or sign into a Student Account to save your lab scores and career matches permanently across visits.
          </p>
          <button
            type="button"
            onClick={onOpenAccount}
            className="px-3.5 py-2 text-xs font-medium bg-sky-700 text-white rounded-lg hover:bg-sky-800 whitespace-nowrap"
          >
            Sign In / Create Account
          </button>
        </div>
      )}

      {/* 4-Column Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-600">Labs Completed</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {attempts.length}
          </div>
          <div className="text-xs text-slate-600 mt-0.5">
            {Object.keys(careerStats).length} of 8 jobs tried
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-600">Average Lab Score</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {avgProficiency}%
          </div>
          <div className="text-xs text-slate-600 mt-0.5">
            Average enjoyment {avgInterest} / 5
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-600">Best Career Match</div>
          <div className="text-xl font-bold text-slate-900 mt-1 truncate">
            {matches[0].career.title}
          </div>
          <div className="text-xs font-mono tabular-nums text-sky-800 mt-0.5">
            {matches[0].alignmentScore}% overall match
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-600">Strongest Subject</div>
          <div className="text-xl font-bold text-slate-900 mt-1 truncate">
            {strongestSubject}
          </div>
          <div className="text-xs text-slate-600 mt-0.5">
            {subjectMetrics[strongestSubject]?.sessions || 0} lab session(s)
          </div>
        </div>
      </div>

      {/* Career Match Section */}
      {sectionFilter !== 'history' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Your Best-Fit Career Paths
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Ranked using your lab scores, how much you enjoyed each job, and your favorite school subjects.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Favorite school subjects">
              <span className="text-xs text-slate-600 mr-1">Favorite subjects:</span>
              {ALL_SUBJECTS.map((subj) => {
                const active = favoriteSubjects.includes(subj);
                return (
                  <button
                    key={subj}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleFavoriteSubject(subj)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-sky-700 border-sky-700 text-white'
                        : 'bg-white border-slate-300 text-slate-800 hover:border-slate-400'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" aria-hidden="true" />}
                    <span>{subj}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {matches.map((m, idx) => (
              <div
                key={m.career.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-mono text-slate-600">
                      #{idx + 1} · {m.career.primarySubjects.join(' & ')}
                    </span>
                    <span className="text-sm font-mono font-bold tabular-nums text-sky-800">
                      {m.alignmentScore}% match
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {m.career.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{m.reason}</p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200/70">
                  <div
                    className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden"
                    role="progressbar"
                    aria-label={`${m.career.title} match score`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={m.alignmentScore}
                    aria-valuetext={`${m.alignmentScore} percent`}
                  >
                    <div
                      className={`h-full ${idx === 0 ? 'bg-sky-700' : 'bg-slate-700'}`}
                      style={{ width: `${m.alignmentScore}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectCareer(m.career.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-900 hover:border-sky-600 whitespace-nowrap shrink-0"
                  >
                    <span>{m.attempted ? 'Practice Again' : 'Try Lab'}</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Charts, Skills & Session History */}
      {sectionFilter !== 'match' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Timeline */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-sky-700" aria-hidden="true" />
                  <h2 className="text-base font-bold text-slate-900">
                    Scores & Enjoyment Over Time
                  </h2>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-sky-700 inline-block" aria-hidden="true" /> Lab Score (%)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-amber-600 inline-block" aria-hidden="true" /> Enjoyment
                  </span>
                </div>
              </div>

              {chartPoints.length === 0 ? (
                <div className="h-48 border border-dashed border-slate-200 rounded-lg flex flex-col items-center justify-center text-center p-6">
                  <p className="text-sm font-medium text-slate-800">
                    No simulations completed yet
                  </p>
                  <p className="text-xs text-slate-600 mt-1 max-w-sm">
                    Try any 3-minute job simulation to see your scores and interest graph build over time.
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectCareer('doctor')}
                    className="mt-3 px-4 py-2 text-xs font-medium bg-sky-700 text-white rounded-lg hover:bg-sky-800"
                  >
                    Start Your First Lab
                  </button>
                </div>
              ) : (
                <div className="workbench-grid border border-slate-200 rounded-lg p-3">
                  <svg
                    viewBox="0 0 560 190"
                    className="w-full h-48"
                    role="img"
                    aria-labelledby="progress-chart-title progress-chart-desc"
                  >
                    <title id="progress-chart-title">Scores and Enjoyment Over Time</title>
                    <desc id="progress-chart-desc">
                      Line chart showing {chartPoints.length} recent lab sessions. Latest session:{' '}
                      {chartPoints[chartPoints.length - 1]?.careerTitle} with score{' '}
                      {chartPoints[chartPoints.length - 1]?.score}% and enjoyment{' '}
                      {chartPoints[chartPoints.length - 1]?.rating} out of 5.
                    </desc>
                    {[0, 25, 50, 75, 100].map((tick) => {
                      const y = 165 - (tick / 100) * 135;
                      return (
                        <g key={tick}>
                          <line x1="32" y1={y} x2="540" y2={y} stroke="#E2E8F0" strokeWidth="1" />
                          <text x="6" y={y + 4} className="fill-slate-600 text-[10px] font-mono">
                            {tick}%
                          </text>
                        </g>
                      );
                    })}
                    {chartPoints.length > 1 && (
                      <>
                        <polyline
                          fill="none"
                          stroke="#B45309"
                          strokeWidth="2"
                          strokeDasharray="4 4"
                          points={intPolyline}
                        />
                        <polyline
                          fill="none"
                          stroke="#0369A1"
                          strokeWidth="2.5"
                          points={profPolyline}
                        />
                      </>
                    )}
                    {chartPoints.map((pt, idx) => (
                      <g key={pt.id}>
                        <circle cx={pt.x} cy={pt.yInt} r="3.5" fill="#B45309" />
                        <circle cx={pt.x} cy={pt.yProf} r="4.5" fill="#0369A1" stroke="#FFFFFF" strokeWidth="1.5" />
                        <text
                          x={pt.x}
                          y="182"
                          textAnchor="middle"
                          className="fill-slate-600 text-[9px] font-mono"
                        >
                          #{idx + 1}
                        </text>
                      </g>
                    ))}
                  </svg>
                  <ul className="sr-only" aria-label="Plotted session points">
                    {chartPoints.map((pt, idx) => (
                      <li key={pt.id}>
                        Session {idx + 1}: {pt.careerTitle}, lab score {pt.score}%, enjoyment {pt.rating} out of 5.
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* 5 Skill Pillars */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-sky-700" aria-hidden="true" />
                <h2 className="text-base font-bold text-slate-900">Your Skill Strengths</h2>
              </div>

              <div className="space-y-3.5">
                {ALL_SKILL_PILLARS.map((pillar) => {
                  const val = skillProficiency[pillar];
                  const meta = SKILL_PILLAR_LABELS[pillar];
                  return (
                    <div key={pillar} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">{meta.label}</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {val}%
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={meta.label}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={val}
                        aria-valuetext={`${val} percent`}
                        className="w-full h-2 bg-slate-100 rounded-full overflow-hidden"
                      >
                        <div
                          className="h-full bg-sky-700 transition-all duration-300"
                          style={{ width: `${val}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-600">{meta.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Session Attempt History Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Completed Lab History</h2>
              <span className="text-xs font-mono tabular-nums text-slate-600">
                {sortedAttempts.length} total
              </span>
            </div>

            {sortedAttempts.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-600">
                Your completed labs will appear here with scores, star ratings, and time spent.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <caption className="sr-only">
                    Completed lab history showing career, level, summary, score, enjoyment rating, and duration
                  </caption>
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                    <tr>
                      <th scope="col" className="py-2.5 px-4 font-medium">Career</th>
                      <th scope="col" className="py-2.5 px-4 font-medium">Level</th>
                      <th scope="col" className="py-2.5 px-4 font-medium">Summary</th>
                      <th scope="col" className="py-2.5 px-4 font-medium text-right">Score</th>
                      <th scope="col" className="py-2.5 px-4 font-medium text-right">Enjoyment</th>
                      <th scope="col" className="py-2.5 px-4 font-medium text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[...sortedAttempts].reverse().map((att) => {
                      const career = getCareerById(att.careerId);
                      return (
                        <tr key={att.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-semibold text-slate-900">
                            {career?.title || att.careerId}
                          </td>
                          <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600">
                            Lvl {att.level}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600 max-w-md truncate">
                            {att.summaryNote || att.subjectsPracticed.join(', ')}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {att.proficiencyScore}%
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-amber-800">
                            {att.interestRating}/5
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                            {att.durationSeconds}s
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
