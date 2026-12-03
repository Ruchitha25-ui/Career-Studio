import { useState } from 'react';
import { ArrowLeft, BookOpen, CheckCircle2, ChevronDown, ChevronUp, Star, UserCheck } from 'lucide-react';
import type { CareerDefinition, SimulationCompletionPayload } from '../types/career';
import { useStudent } from '../context/StudentContext';
import DoctorSim from './simulations/DoctorSim';
import ArchitectSim from './simulations/ArchitectSim';
import SoftwareSim from './simulations/SoftwareSim';
import MechanicalSim from './simulations/MechanicalSim';
import ElectricianSim from './simulations/ElectricianSim';
import ChipDesignerSim from './simulations/ChipDesignerSim';
import AerospaceSim from './simulations/AerospaceSim';
import BiotechSim from './simulations/BiotechSim';

interface SimulationStudioProps {
  career: CareerDefinition;
  onBack: () => void;
  onOpenAccount: () => void;
  onOpenDashboard: () => void;
}

export default function SimulationStudio({
  career,
  onBack,
  onOpenAccount,
  onOpenDashboard,
}: SimulationStudioProps) {
  const { careerStats, isAuthenticated, recordSimulationAttempt } = useStudent();
  const [showSubjects, setShowSubjects] = useState(false);
  const [pendingCompletion, setPendingCompletion] = useState<SimulationCompletionPayload | null>(null);
  const [interestRating, setInterestRating] = useState<number>(4);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved-cloud' | 'saved-guest'>('idle');

  const stat = careerStats[career.id];
  const initialLevel = stat?.unlockedLevel ?? 1;

  const handleComplete = (payload: SimulationCompletionPayload) => {
    setPendingCompletion(payload);
    setSaveState('idle');
  };

  const handleSaveResult = async () => {
    if (!pendingCompletion) return;
    setSaveState('saving');
    const result = await recordSimulationAttempt(pendingCompletion, interestRating);
    setSaveState(result.savedToCloud ? 'saved-cloud' : 'saved-guest');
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
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Careers
          </button>
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{career.category}</span>
              <span aria-hidden="true">·</span>
              <span>Uses {career.primarySubjects.join(' & ')}</span>
              {stat && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-700">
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
          onClick={() => setShowSubjects((prev) => !prev)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <BookOpen className="w-3.5 h-3.5 text-sky-600" />
          <span>School Subjects Used Here</span>
          {showSubjects ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Always-Visible 3-Step Visual Quick Guide */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="text-xs font-semibold text-slate-800 mb-3">
          How to Play This Lab in 3 Steps:
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {career.quickSteps.map((stepText, idx) => (
            <div key={idx} className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-sky-600 text-white text-xs font-mono font-bold flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <p className="text-xs text-slate-700 leading-relaxed">{stepText}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Collapsible Grades 9-12 Subject Bridge Drawer */}
      {showSubjects && (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {career.subjectConnections.map((conn) => (
              <div key={conn.topic} className="space-y-1.5">
                <div className="text-xs font-medium text-sky-700">
                  {conn.subject} · {conn.gradeTag}
                </div>
                <h2 className="text-sm font-semibold text-slate-900">{conn.topic}</h2>
                <p className="text-xs text-slate-600 leading-relaxed">{conn.howUsedOnJob}</p>
                <div className="pt-1 text-xs font-mono text-slate-800">{conn.formulaOrConcept}</div>
              </div>
            ))}
            <div className="space-y-1.5 md:border-l md:border-slate-100 md:pl-5">
              <div className="text-xs font-medium text-slate-500">What This Job Does Daily</div>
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
        <div className="bg-white border border-sky-200 rounded-xl p-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-sky-700">
                <CheckCircle2 className="w-4 h-4" />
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
                <div className="flex items-center gap-1" role="group" aria-label="Interest rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setInterestRating(star)}
                      className={`p-2 rounded-lg border transition-colors ${
                        star <= interestRating
                          ? 'bg-amber-50 border-amber-300 text-amber-600'
                          : 'bg-white border-slate-200 text-slate-300 hover:text-slate-400'
                      }`}
                      aria-label={`Rate interest ${star} out of 5`}
                    >
                      <Star className="w-4 h-4 fill-current" />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-mono tabular-nums text-slate-700">
                    {interestRating}/5
                  </span>
                </div>

                <button
                  type="button"
                  disabled={saveState === 'saving'}
                  onClick={handleSaveResult}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors whitespace-nowrap"
                >
                  {saveState === 'saving'
                    ? 'Saving...'
                    : isAuthenticated
                    ? 'Save to Account'
                    : 'Save to My Session'}
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-medium text-emerald-700">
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
                    <UserCheck className="w-3.5 h-3.5" />
                    Link Account to Keep Forever
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  See My Progress & Match
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Active Interactive Simulation Stage */}
      {renderSimulation()}
    </div>
  );
}
