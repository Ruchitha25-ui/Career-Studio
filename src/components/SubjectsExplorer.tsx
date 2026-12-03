import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { CAREERS, SCHOOL_SUBJECTS } from '../data/careers';
import { useAccessibility } from '../context/AccessibilityContext';
import { useStudent } from '../context/StudentContext';
import type { CareerId, SchoolSubject } from '../types/career';

interface SubjectsExplorerProps {
  onSelectCareer: (careerId: CareerId) => void;
}

function SubjectPhoto({ src, name }: { src: string; name: string }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="aspect-[4/3] w-full rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
      {!failed ? (
        <img
          src={src}
          alt={`${name} school laboratory equipment`}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full workbench-grid flex items-center justify-center p-4 text-center">
          <span className="text-sm font-bold text-slate-900">{name}</span>
        </div>
      )}
    </div>
  );
}

export default function SubjectsExplorer({ onSelectCareer }: SubjectsExplorerProps) {
  const { user, guestFavoriteSubjects, updateProfile } = useStudent();
  const { announce } = useAccessibility();
  const activeSubjects = user?.favoriteSubjects ?? guestFavoriteSubjects;

  const toggleFavorite = async (subj: SchoolSubject) => {
    const isAdding = !activeSubjects.includes(subj);
    const next = isAdding
      ? [...activeSubjects, subj]
      : activeSubjects.filter((s) => s !== subj);
    await updateProfile({ favoriteSubjects: next });
    announce(`${subj} ${isAdding ? 'added to' : 'removed from'} favorite subjects`);
  };

  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-sky-800">Grades 9–12 & Intermediate Subjects</p>
          <h1 className="text-2xl font-bold text-slate-900 text-balance">
            See Where Your School Subjects Lead
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Tap the subjects you enjoy most in school. We use your picks to highlight matching careers and show exactly how classroom topics work on the job.
          </p>
        </div>

        <div className="space-y-2 shrink-0">
          <div className="text-xs font-medium text-slate-800">
            Subjects You Like Most:
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Favorite school subjects">
            {SCHOOL_SUBJECTS.map((subj) => {
              const selected = activeSubjects.includes(subj.name);
              return (
                <button
                  key={subj.name}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleFavorite(subj.name)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    selected
                      ? 'bg-sky-700 border-sky-700 text-white'
                      : 'bg-white border-slate-300 text-slate-800 hover:border-slate-400'
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                  <span>{subj.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Subject Cards with Photos */}
      <div className="space-y-6">
        {SCHOOL_SUBJECTS.map((subj) => {
          const isFav = activeSubjects.includes(subj.name);
          const matchingCareers = CAREERS.filter((c) => c.primarySubjects.includes(subj.name));

          return (
            <section
              key={subj.name}
              className={`bg-white border rounded-xl p-6 transition-colors ${
                isFav ? 'border-sky-300' : 'border-slate-200'
              }`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left: Photo + Plain Overview */}
                <div className="lg:col-span-4 space-y-3">
                  <SubjectPhoto src={subj.imageUrl} name={subj.name} />
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-xl font-bold text-slate-900">{subj.name}</h2>
                      <button
                        type="button"
                        aria-pressed={isFav}
                        aria-label={`Mark ${subj.name} as favorite subject`}
                        onClick={() => toggleFavorite(subj.name)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                          isFav
                            ? 'bg-sky-50 border-sky-300 text-sky-900'
                            : 'bg-white border-slate-300 text-slate-700 hover:border-slate-400'
                        }`}
                      >
                        {isFav ? 'Liked' : 'Mark Favorite'}
                      </button>
                    </div>
                    <p className="text-xs font-medium text-slate-600 mt-0.5">{subj.focusLabel}</p>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">{subj.plainIntro}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <div className="text-xs font-semibold text-slate-800 mb-1.5">
                      School & Intermediate Topics
                    </div>
                    <ul className="space-y-1 text-xs text-slate-600">
                      {subj.intermediateTopics.map((topic) => (
                        <li key={topic}>• {topic}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Right: Careers Using This Subject */}
                <div className="lg:col-span-8 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <span className="text-xs font-semibold text-slate-700">
                      Careers Where You Use {subj.name}
                    </span>
                    <span className="text-xs font-mono text-slate-600 tabular-nums">
                      {matchingCareers.length} career studio{matchingCareers.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {matchingCareers.map((career) => {
                      const conn = career.subjectConnections.find((sc) => sc.subject === subj.name);
                      return (
                        <div
                          key={career.id}
                          className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-3"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="text-sm font-bold text-slate-900">{career.title}</h3>
                              <span className="text-[11px] font-mono text-slate-600">
                                {conn?.gradeTag}
                              </span>
                            </div>
                            {conn && (
                              <>
                                <div className="text-xs font-semibold text-sky-800">{conn.topic}</div>
                                <p className="text-xs text-slate-600 leading-relaxed">
                                  {conn.howUsedOnJob}
                                </p>
                                <div className="text-[11px] font-mono text-slate-800 pt-1">
                                  {conn.formulaOrConcept}
                                </div>
                              </>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onSelectCareer(career.id)}
                            className="inline-flex items-center justify-between px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-900 hover:border-sky-500 transition-colors"
                          >
                            <span>Try {career.title} Lab</span>
                            <ArrowRight className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
