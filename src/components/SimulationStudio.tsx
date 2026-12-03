import React, { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, ChevronDown, ChevronUp, Star, UserCheck } from 'lucide-react';
import type { CareerDefinition, CareerId, SimulationCompletionPayload } from '../types/career';
import { useAccessibility } from '../context/AccessibilityContext';
import { useStudent } from '../context/StudentContext';
import { computeCareerMatches } from '../utils/alignment';

const DoctorSim = lazy(() => import('./simulations/DoctorSim'));
const ArchitectSim = lazy(() => import('./simulations/ArchitectSim'));
const SoftwareSim = lazy(() => import('./simulations/SoftwareSim'));
const MechanicalSim = lazy(() => import('./simulations/MechanicalSim'));
const ElectricianSim = lazy(() => import('./simulations/ElectricianSim'));
const ChipDesignerSim = lazy(() => import('./simulations/ChipDesignerSim'));
const AerospaceSim = lazy(() => import('./simulations/AerospaceSim'));
const BiotechSim = lazy(() => import('./simulations/BiotechSim'));

interface SimulationStudioProps {
  career: CareerDefinition;
  onBack: () => void;
  onSelectCareer: (careerId: CareerId) => void;
  onOpenAccount: () => void;
  onOpenDashboard: () => void;
}

export default function SimulationStudio({
  career,
  onBack,
  onSelectCareer,
  onOpenAccount,
  onOpenDashboard,
}: SimulationStudioProps) {
  const { user, attempts, careerStats, guestFavoriteSubjects, isAuthenticated, recordSimulationAttempt } =
    useStudent();
  const { announce } = useAccessibility();
  const [showSubjects, setShowSubjects] = useState(false);
  const [pendingCompletion, setPendingCompletion] = useState<SimulationCompletionPayload | null>(null);
  const [interestRating, setInterestRating] = useState<number>(4);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved-cloud' | 'saved-guest'>('idle');
  const starRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const stat = careerStats[career.id];
  const initialLevel = stat?.unlockedLevel ?? 1;
  const favoriteSubjects = user?.favoriteSubjects ?? guestFavoriteSubjects;

  const nextRecommended = useMemo(() => {
    const matches = computeCareerMatches(attempts, careerStats, favoriteSubjects);
    return matches.find((m) => m.career.id !== career.id && !m.attempted) || matches.find((m) => m.career.id !== career.id);
  }, [attempts, careerStats, favoriteSubjects, career.id]);

  const handleComplete = (payload: SimulationCompletionPayload) => {
    setPendingCompletion(payload);
    setSaveState('idle');
    announce(`${career.title} lab completed with score ${payload.proficiencyScore} percent`);
  };

  const handleSaveResult = async () => {
    if (!pendingCompletion) return;
    setSaveState('saving');
    const result = await recordSimulationAttempt(pendingCompletion, interestRating);
    setSaveState(result.savedToCloud ? 'saved-cloud' : 'saved-guest');
    announce(
      result.savedToCloud
        ? 'Lab score and rating saved to your student account'
        : 'Lab score and rating saved to your session'
    );
  };

  const handleStarKeyDown = (e: React.KeyboardEvent, star: number) => {
    let nextStar: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      nextStar = Math.min(5, star + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      nextStar = Math.max(1, star - 1);
    } else if (e.key === 'Home') {
      nextStar = 1;
    } else if (e.key === 'End') {
      nextStar = 5;
    }
    if (nextStar !== null) {
      e.preventDefault();
      setInterestRating(nextStar);
      starRefs.current[nextStar - 1]?.focus();
    }
  };

  const renderSimulation = () => {
    switch (career.id) {
      case 'doctor':
        return <DoctorSim onComplete={handleComplete} initialLevel={initialLevel} />;
      case 'architect':
        return <ArchitectSim onComplete={handleComplete} initialLevel={initialLevel} />;
      case 'software-engineer':
        return <SoftwareSim onComplete={handleComplete} initialLevel={initialLevel} />;
      case 'mechanical-engineer':
        return <MechanicalSim onComplete={handleComplete} initialLevel={initialLevel} />;
      case 'electrician':
        return <ElectricianSim onComplete={handleComplete} initialLevel={initialLevel} />;
      case 'chip-designer':
        return <ChipDesignerSim onComplete={handleComplete} initialLevel={initialLevel} />;
      case 'aerospace-engineer':
        return <AerospaceSim onComplete={handleComplete} initialLevel={initialLevel} />;
      case 'biotech-researcher':
        return <BiotechSim onComplete={handleComplete} initialLevel={initialLevel} />;
    }
  };

  return (
    <div className="space-y-5">
      {/* Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to Careers
          </button>
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span>{career.category}</span>
              <span aria-hidden="true">·</span>
              <span>Uses {career.primarySubjects.join(' & ')}</span>
              {stat && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-800">
                    Best {stat.bestScore}%
                  </span>
                </>
              )}
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mt-0.5">
              {career.title} — {career.simulationTitle}
            </h1>
          </div>
        </div>

        <button
          type="button"
          aria-expanded={showSubjects}
          aria-controls="subject-bridge-panel"
          onClick={() => setShowSubjects((prev) => !prev)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <BookOpen className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
          <span>School Subjects Used Here</span>
          {showSubjects ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Always-Visible 3-Step Visual Quick Guide */}
      <section aria-label="Simulation instructions" className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="text-xs font-semibold text-slate-900 mb-3">
          How to Play This Lab in 3 Steps:
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {career.quickSteps.map((stepText, idx) => (
            <div key={idx} className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="w-6 h-6 rounded-full bg-sky-700 text-white text-xs font-mono font-bold flex items-center justify-center shrink-0"
              >
                {idx + 1}
              </span>
              <p className="text-xs text-slate-700 leading-relaxed">
                <span className="sr-only">Step {idx + 1}: </span>
                {stepText}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Collapsible Grades 9-12 Subject Bridge Drawer */}
      {showSubjects && (
        <div id="subject-bridge-panel" className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {career.subjectConnections.map((conn) => (
              <div key={conn.topic} className="space-y-1.5">
                <div className="text-xs font-medium text-sky-800">
                  {conn.subject} · {conn.gradeTag}
                </div>
                <h2 className="text-sm font-semibold text-slate-900">{conn.topic}</h2>
                <p className="text-xs text-slate-700 leading-relaxed">{conn.howUsedOnJob}</p>
                <div className="pt-1 text-xs font-mono text-slate-900">{conn.formulaOrConcept}</div>
              </div>
            ))}
            <div className="space-y-1.5 md:border-l md:border-slate-100 md:pl-5">
              <div className="text-xs font-medium text-slate-600">What This Job Does Daily</div>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {career.dailyTasks.map((task) => (
                  <li key={task} className="leading-relaxed">
                    • {task}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Post-Simulation Interest & Save Bar */}
      {pendingCompletion && (
        <div
          role="status"
          aria-live="polite"
          className="bg-white border border-sky-300 rounded-xl p-5"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-sky-800">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Lab Completed · Score {pendingCompletion.proficiencyScore}%</span>
              </div>
              <h3 className="text-base font-semibold text-slate-900 mt-1">
                How much did you enjoy working as a {career.title}?
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Your star rating plus your lab score updates your Career Match ranking.
              </p>
            </div>

            {saveState === 'idle' || saveState === 'saving' ? (
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1" role="radiogroup" aria-label="Enjoyment rating out of 5">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const checked = star === interestRating;
                    const filled = star <= interestRating;
                    return (
                      <button
                        key={star}
                        ref={(el) => {
                          starRefs.current[star - 1] = el;
                        }}
                        type="button"
                        role="radio"
                        tabIndex={checked ? 0 : -1}
                        aria-checked={checked}
                        onKeyDown={(e) => handleStarKeyDown(e, star)}
                        onClick={() => setInterestRating(star)}
                        className={`p-2 rounded-lg border transition-colors ${
                          filled
                            ? 'bg-amber-50 border-amber-500 text-amber-800'
                            : 'bg-white border-slate-300 text-slate-600 hover:text-slate-800'
                        }`}
                        aria-label={`Rate enjoyment ${star} out of 5`}
                      >
                        <Star className={`w-4 h-4 ${filled ? 'fill-current' : ''}`} aria-hidden="true" />
                      </button>
                    );
                  })}
                  <span className="ml-2 text-xs font-mono tabular-nums text-slate-800">
                    {interestRating}/5
                  </span>
                </div>

                <button
                  type="button"
                  disabled={saveState === 'saving'}
                  onClick={handleSaveResult}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-sky-700 text-white hover:bg-sky-800 transition-colors whitespace-nowrap"
                >
                  {saveState === 'saving'
                    ? 'Saving...'
                    : isAuthenticated
                    ? 'Save to Account'
                    : 'Save to My Session'}
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-medium text-emerald-800">
                  {saveState === 'saved-cloud'
                    ? 'Saved and linked to your student account.'
                    : 'Saved to this session.'}
                </span>
                {!isAuthenticated && (
                  <button
                    type="button"
                    onClick={onOpenAccount}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap"
                  >
                    <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    Link Account to Keep Forever
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-900 hover:bg-slate-50 whitespace-nowrap"
                >
                  See My Progress & Match
                </button>
                {nextRecommended && (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingCompletion(null);
                      setSaveState('idle');
                      onSelectCareer(nextRecommended.career.id);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-sky-700 text-white hover:bg-sky-800 whitespace-nowrap"
                  >
                    <span>Try {nextRecommended.career.title} Next</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Lazy-Loaded Interactive Simulation Stage */}
      <Suspense
        fallback={
          <div
            role="status"
            aria-live="polite"
            className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600"
          >
            Loading {career.title} workbench...
          </div>
        }
      >
        {renderSimulation()}
      </Suspense>
    </div>
  );
}
