import { useState } from 'react';
import { getCareerById } from './data/careers';
import { StudentProvider, useStudent } from './context/StudentContext';
import type { CareerId } from './types/career';
import ExploreHub from './components/ExploreHub';
import SubjectsExplorer from './components/SubjectsExplorer';
import ProgressDashboard from './components/ProgressDashboard';
import SimulationStudio from './components/SimulationStudio';
import AccountModal from './components/AccountModal';

type ActiveView = 'explore' | 'subjects' | 'dashboard' | 'simulation';

function AppShell() {
  const { user, isAuthenticated } = useStudent();
  const [view, setView] = useState<ActiveView>('explore');
  const [activeCareerId, setActiveCareerId] = useState<CareerId>('doctor');
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  const openCareer = (careerId: CareerId) => {
    setActiveCareerId(careerId);
    setView('simulation');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigate = (next: ActiveView) => {
    setView(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeCareer = getCareerById(activeCareerId);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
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
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                view === 'explore' || view === 'simulation'
                  ? 'text-slate-900 border-sky-600'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Careers
            </button>
            <button
              type="button"
              onClick={() => navigate('subjects')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                view === 'subjects'
                  ? 'text-slate-900 border-sky-600'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              School Subjects
            </button>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                view === 'dashboard'
                  ? 'text-slate-900 border-sky-600'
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
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-sky-600 transition-colors whitespace-nowrap shrink-0"
            >
              {isAuthenticated && user ? user.displayName : 'Sign In'}
            </button>
          </div>
        </div>

        {/* Compact mobile nav row */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center justify-around gap-2 text-xs font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => navigate('explore')}
            className={`px-2 py-1 whitespace-nowrap shrink-0 ${
              view === 'explore' || view === 'simulation' ? 'text-sky-700 font-semibold' : ''
            }`}
          >
            Careers
          </button>
          <button
            type="button"
            onClick={() => navigate('subjects')}
            className={`px-2 py-1 whitespace-nowrap shrink-0 ${
              view === 'subjects' ? 'text-sky-700 font-semibold' : ''
            }`}
          >
            School Subjects
          </button>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className={`px-2 py-1 whitespace-nowrap shrink-0 ${
              view === 'dashboard' ? 'text-sky-700 font-semibold' : ''
            }`}
          >
            My Progress & Match
          </button>
        </nav>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8">
        {view === 'explore' && (
          <ExploreHub
            onSelectCareer={openCareer}
            onOpenDashboard={() => navigate('dashboard')}
            onOpenSubjects={() => navigate('subjects')}
          />
        )}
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
            onOpenAccount={() => setAccountModalOpen(true)}
            onOpenDashboard={() => navigate('dashboard')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>Career Studio · Interactive Career Exploration for Grades 9–12</span>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => navigate('explore')} className="hover:text-slate-800">
              Careers
            </button>
            <button type="button" onClick={() => navigate('subjects')} className="hover:text-slate-800">
              School Subjects
            </button>
            <button type="button" onClick={() => navigate('dashboard')} className="hover:text-slate-800">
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
    <StudentProvider>
      <AppShell />
    </StudentProvider>
  );
}
