import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { CAREERS } from '../data/careers';
import { useAccessibility } from '../context/AccessibilityContext';
import { useStudent } from '../context/StudentContext';
import type { CareerDefinition, CareerId, SchoolSubject } from '../types/career';
import { ALL_SUBJECTS, computeCareerMatches } from '../utils/alignment';

interface ExploreHubProps {
  onSelectCareer: (careerId: CareerId) => void;
  onOpenDashboard: () => void;
  onOpenSubjects: () => void;
}

function CareerPhoto({ career }: { career: CareerDefinition }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 border-b border-slate-200">
      {!imgFailed ? (
        <img
          src={career.imageUrl}
          alt={`${career.title} workspace and tools`}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
        />
      ) : (
        <div className="w-full h-full workbench-grid p-4 flex flex-col items-center justify-center text-center">
          <span className="text-sm font-bold text-slate-900">{career.title}</span>
          <span className="text-xs text-slate-600 mt-1">{career.simulationTitle}</span>
        </div>
      )}
    </div>
  );
}

export default function ExploreHub({
  onSelectCareer,
  onOpenDashboard,
  onOpenSubjects,
}: ExploreHubProps) {
  const { user, attempts, careerStats, guestFavoriteSubjects } = useStudent();
  const { announce } = useAccessibility();
  const [subjectFilter, setSubjectFilter] = useState<'All' | SchoolSubject>('All');
  const [query, setQuery] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const hasFilteredRef = useRef(false);

  const favoriteSubjects = user?.favoriteSubjects ?? guestFavoriteSubjects;
  const matches = useMemo(
    () => computeCareerMatches(attempts, careerStats, favoriteSubjects),
    [attempts, careerStats, favoriteSubjects]
  );

  const filteredCareers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CAREERS.filter((c) => {
      const subjectOk =
        subjectFilter === 'All' || c.primarySubjects.includes(subjectFilter);
      const queryOk =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.roleSubtitle.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.primarySubjects.some((s) => s.toLowerCase().includes(q));
      return subjectOk && queryOk;
    });
  }, [subjectFilter, query]);

  useEffect(() => {
    if (!hasFilteredRef.current) {
      hasFilteredRef.current = true;
      return;
    }
    const label = subjectFilter === 'All' ? 'all subjects' : subjectFilter;
    announce(`Showing ${filteredCareers.length} of ${CAREERS.length} career studios for ${label}`);
  }, [filteredCareers.length, subjectFilter, query, announce]);

  const topMatch = matches[0];

  return (
    <div className="space-y-9">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-7 lg:p-9 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-sky-800">
              For High School & Intermediate Students (Grades 9–12)
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight text-balance leading-[1.15]">
              Try real jobs in 3 minutes to discover what fits you
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              Not sure which career or college path suits your strengths? Play short, hands-on simulations of 8 real careers, see how your school subjects show up on the job, and track your best matches.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onSelectCareer(topMatch.career.id)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-sky-700 text-white rounded-lg hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Try {topMatch.career.title} Lab</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenSubjects}
              className="px-4 py-2.5 text-sm font-medium bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Pick by School Subject
            </button>
            {attempts.length > 0 && (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="px-4 py-2.5 text-sm font-medium text-sky-800 hover:text-sky-900 transition-colors whitespace-nowrap shrink-0"
              >
                See My Match ({topMatch.alignmentScore}%)
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden min-h-[240px]">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_career_workbench_1796302696884.jpg"
              alt="Precision career workbench with blueprints, stethoscope, silicon wafer, and multimeter"
              referrerPolicy="no-referrer"
              decoding="async"
              fetchPriority="high"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full lg:h-full object-cover"
            />
          ) : (
            <div className="w-full h-full workbench-grid p-6 flex flex-col justify-center items-center text-center">
              <p className="text-sm font-semibold text-slate-900">8 Hands-On Career Studios</p>
              <p className="text-xs text-slate-600 mt-1">
                Built around Grades 9–12 Physics, Math, Chemistry, Biology & CS
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 3-Step Start Guide */}
      <section aria-label="How Career Studio works" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-3.5">
          <span aria-hidden="true" className="w-7 h-7 rounded-full bg-sky-700 text-white text-xs font-mono font-bold flex items-center justify-center shrink-0">
            1
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Pick a Career or Subject</h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Choose any of the 8 jobs below, or filter by school subjects you enjoy like Biology, Physics, or Math.
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-3.5">
          <span aria-hidden="true" className="w-7 h-7 rounded-full bg-sky-700 text-white text-xs font-mono font-bold flex items-center justify-center shrink-0">
            2
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Follow the 3-Step Lab</h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Every simulation opens with simple 3-step instructions—no background knowledge needed to get started.
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-3.5">
          <span aria-hidden="true" className="w-7 h-7 rounded-full bg-sky-700 text-white text-xs font-mono font-bold flex items-center justify-center shrink-0">
            3
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900">See Your Match & Progress</h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Rate how much you enjoyed each task and check <strong>My Progress & Match</strong> to track your top careers.
            </p>
          </div>
        </div>
      </section>

      {/* Catalog Filter Bar & 8 Unique-Photo Career Cards */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Choose a Career to Try</h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Each studio lets you solve real workplace tasks and shows which school subjects are behind them.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-600 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search jobs or subjects..."
                aria-label="Search jobs or subjects"
                className="pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700 w-52"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg" role="group" aria-label="Filter careers by school subject">
              <button
                type="button"
                aria-pressed={subjectFilter === 'All'}
                onClick={() => setSubjectFilter('All')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  subjectFilter === 'All'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                All Jobs
              </button>
              {ALL_SUBJECTS.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  aria-pressed={subjectFilter === subj}
                  onClick={() => setSubjectFilter(subj)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    subjectFilter === subj
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredCareers.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <p className="text-sm font-medium text-slate-800">
              No career studios match that filter.
            </p>
            <button
              type="button"
              onClick={() => { setSubjectFilter('All'); setQuery(''); }}
              className="mt-3 px-3.5 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg"
            >
              Show All 8 Careers
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {filteredCareers.map((career) => {
              const stat = careerStats[career.id];
              const match = matches.find((m) => m.career.id === career.id);
              return (
                <article
                  key={career.id}
                  className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between transition-colors hover:border-slate-300"
                >
                  <div>
                    <CareerPhoto career={career} />
                    <div className="p-5 space-y-2">
                      <div className="text-xs text-slate-600">
                        Uses {career.primarySubjects.join(' & ')}
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 leading-snug">
                        {career.title}
                      </h3>
                      <p className="text-xs font-medium text-slate-600">
                        {career.simulationTitle}
                      </p>
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                        {career.summary}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div className="text-xs font-mono tabular-nums text-slate-600">
                      {stat ? (
                        <span>
                          Best <strong className="text-slate-900">{stat.bestScore}%</strong> · Lvl {stat.unlockedLevel}
                        </span>
                      ) : match ? (
                        <span>{match.alignmentScore}% match</span>
                      ) : (
                        <span>3 quick levels</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectCareer(career.id)}
                      aria-label={`Try Lab: ${career.title}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Try Lab</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
