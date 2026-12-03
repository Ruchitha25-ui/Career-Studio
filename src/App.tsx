import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { getCareerById } from './data/careers';
import { AccessibilityProvider, useAccessibility } from './context/AccessibilityContext';
import { StudentProvider, useStudent } from './context/StudentContext';
import type { CareerId } from './types/career';
import AccessibilityToolbar from './components/AccessibilityToolbar';
import ErrorBoundary from './components/ErrorBoundary';
import ExploreHub from './components/ExploreHub';
import AccountModal from './components/AccountModal';

const SubjectsExplorer = lazy(() => import('./components/SubjectsExplorer'));
const ProgressDashboard = lazy(() => import('./components/ProgressDashboard'));
const SimulationStudio = lazy(() => import('./components/SimulationStudio'));

type ActiveView = 'explore' | 'subjects' | 'dashboard' | 'simulation';

function ViewFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600"
    >
      Loading studio workspace...
    </div>
  );
}

function AppShell() {
  const { user, isAuthenticated, isHydrating } = useStudent();
  const { announce, scrollBehavior } = useAccessibility();
  const [view, setView] = useState<ActiveView>('explore');
  const [activeCareerId, setActiveCareerId] = useState<CareerId>('doctor');
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  const mainRef = useRef<HTMLElement>(null);
  const hasNavigatedRef = useRef(false);

  const activeCareer = getCareerById(activeCareerId);

  useEffect(() => {
    if (!hasNavigatedRef.current) return;
    mainRef.current?.focus({ preventScroll: true });

    if (view === 'explore') {
      announce('Viewing Explore Careers');
    } else if (view === 'subjects') {
      announce('Viewing School Subjects');
    } else if (view === 'dashboard') {
      announce('Viewing My Progress and Career Match');
    } else if (view === 'simulation' && activeCareer) {
      announce(`Opened ${activeCareer.title} simulation lab`);
    }
  }, [view, activeCareerId, activeCareer, announce]);

  const openCareer = (careerId: CareerId) => {
    hasNavigatedRef.current = true;
    setActiveCareerId(careerId);
    setView('simulation');
    window.scrollTo({ top: 0, behavior: scrollBehavior });
  };

  const navigate = (next: ActiveView) => {
    hasNavigatedRef.current = true;
    setView(next);
    window.scrollTo({ top: 0, behavior: scrollBehavior });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <a
        href="#main-content"
        onClick={() => mainRef.current?.focus()}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-slate-900 focus:text-white focus:rounded-lg focus:text-xs focus:font-medium"
      >
        Skip to main content
      </a>

      {/* 3-Zone Top Bar Contract with 3 Simple Tabs */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('explore')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Career Studio
          </button>

          {/* Zone 2: 3 Clear Navigation Tabs */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => navigate('explore')}
              aria-current={view === 'explore' || view === 'simulation' ? 'page' : undefined}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                view === 'explore' || view === 'simulation'
                  ? 'text-slate-900 border-sky-700'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Careers
            </button>
            <button
              type="button"
              onClick={() => navigate('subjects')}
              aria-current={view === 'subjects' ? 'page' : undefined}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                view === 'subjects'
                  ? 'text-slate-900 border-sky-700'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              School Subjects
            </button>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              aria-current={view === 'dashboard' ? 'page' : undefined}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                view === 'dashboard'
                  ? 'text-slate-900 border-sky-700'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              My Progress & Match
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setAccountModalOpen(true)}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
            >
              {isHydrating ? 'Account' : isAuthenticated && user ? user.displayName : 'Sign In'}
            </button>
          </div>
        </div>

        {/* Compact mobile nav row */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center justify-around gap-2 text-xs font-medium text-slate-700"
        >
          <button
            type="button"
            onClick={() => navigate('explore')}
            aria-current={view === 'explore' || view === 'simulation' ? 'page' : undefined}
            className={`px-2 py-1.5 whitespace-nowrap shrink-0 ${
              view === 'explore' || view === 'simulation' ? 'text-sky-800 font-semibold' : ''
            }`}
          >
            Careers
          </button>
          <button
            type="button"
            onClick={() => navigate('subjects')}
            aria-current={view === 'subjects' ? 'page' : undefined}
            className={`px-2 py-1.5 whitespace-nowrap shrink-0 ${
              view === 'subjects' ? 'text-sky-800 font-semibold' : ''
            }`}
          >
            School Subjects
          </button>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            aria-current={view === 'dashboard' ? 'page' : undefined}
            className={`px-2 py-1.5 whitespace-nowrap shrink-0 ${
              view === 'dashboard' ? 'text-sky-800 font-semibold' : ''
            }`}
          >
            My Progress & Match
          </button>
        </nav>
      </header>

      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8 focus:outline-none"
      >
        <AccessibilityToolbar />

        {view === 'explore' && (
          <ExploreHub
            onSelectCareer={openCareer}
            onOpenDashboard={() => navigate('dashboard')}
            onOpenSubjects={() => navigate('subjects')}
          />
        )}
        {view !== 'explore' && (
          <Suspense fallback={<ViewFallback />}>
            {view === 'subjects' && <SubjectsExplorer onSelectCareer={openCareer} />}
            {view === 'dashboard' && (
              <ProgressDashboard
                onSelectCareer={openCareer}
                onOpenAccount={() => setAccountModalOpen(true)}
              />
            )}
            {view === 'simulation' && activeCareer && (
              <SimulationStudio
                career={activeCareer}
                onBack={() => navigate('explore')}
                onSelectCareer={openCareer}
                onOpenAccount={() => setAccountModalOpen(true)}
                onOpenDashboard={() => navigate('dashboard')}
              />
            )}
          </Suspense>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <span>Career Studio · Interactive Career Exploration for Grades 9–12</span>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => navigate('explore')} className="hover:text-slate-900">
              Careers
            </button>
            <button type="button" onClick={() => navigate('subjects')} className="hover:text-slate-900">
              School Subjects
            </button>
            <button type="button" onClick={() => navigate('dashboard')} className="hover:text-slate-900">
              My Progress & Match
            </button>
          </div>
        </div>
      </footer>

      <AccountModal
        isOpen={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AccessibilityProvider>
        <StudentProvider>
          <AppShell />
        </StudentProvider>
      </AccessibilityProvider>
    </ErrorBoundary>
  );
}
