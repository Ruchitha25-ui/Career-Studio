import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, LogOut, User, X } from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import { useStudent } from '../context/StudentContext';
import { ALL_SUBJECTS } from '../utils/alignment';
import type { SchoolSubject } from '../types/career';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function AccountModal({ isOpen, onClose }: AccountModalProps) {
  const {
    user,
    isAuthenticated,
    isSyncing,
    attempts,
    guestGradeLevel,
    guestFavoriteSubjects,
    registerAccount,
    loginAccount,
    logoutAccount,
    updateProfile,
  } = useStudent();
  const { announce } = useAccessibility();

  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [gradeLevel, setGradeLevel] = useState(user?.gradeLevel || guestGradeLevel);
  const [favoriteSubjects, setFavoriteSubjects] = useState<SchoolSubject[]>(
    user?.favoriteSubjects || guestFavoriteSubjects
  );
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const dialogCardRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const registerTabRef = useRef<HTMLButtonElement>(null);
  const loginTabRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setGradeLevel(user?.gradeLevel || guestGradeLevel);
    setFavoriteSubjects(user?.favoriteSubjects || guestFavoriteSubjects);
    if (user?.displayName) {
      setDisplayName(user.displayName);
    }
    setError('');
    setSuccessMsg('');
  }, [isOpen, user, guestGradeLevel, guestFavoriteSubjects]);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const focusTimer = window.setTimeout(() => {
      const container = dialogCardRef.current;
      if (!container) return;
      const focusables = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        container.focus();
      }
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab') {
        const container = dialogCardRef.current;
        if (!container) return;
        const focusables = Array.from(
          container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.tabIndex !== -1);
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || !container.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !container.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current && previousFocusRef.current.isConnected) {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleSubject = (subj: SchoolSubject) => {
    setFavoriteSubjects((prev) =>
      prev.includes(subj) ? prev.filter((s) => s !== subj) : [...prev, subj]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (mode === 'login') {
      const res = await loginAccount(identifier, password);
      if (!res.ok) {
        setError(res.error || 'Sign in failed.');
        return;
      }
      announce('Signed in to student account');
      onClose();
      return;
    }

    const res = await registerAccount({
      username,
      email,
      displayName,
      password,
      gradeLevel,
      favoriteSubjects,
    });
    if (!res.ok) {
      setError(res.error || 'Account creation failed.');
      return;
    }
    announce('Student account created and linked');
    onClose();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    const res = await updateProfile({
      displayName: displayName || user?.displayName,
      gradeLevel,
      favoriteSubjects,
    });
    if (!res.ok) {
      setError(res.error || 'Could not update profile.');
    } else {
      const msg = 'Profile and subject preferences updated.';
      setSuccessMsg(msg);
      announce(msg);
    }
  };

  const handleTabKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const nextMode = mode === 'register' ? 'login' : 'register';
      setMode(nextMode);
      setError('');
      if (nextMode === 'login') {
        loginTabRef.current?.focus();
      } else {
        registerTabRef.current?.focus();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogCardRef}
        tabIndex={-1}
        className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 shadow-xl max-h-[90vh] overflow-y-auto focus:outline-none"
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-sky-700" aria-hidden="true" />
            <h2 id="account-modal-title" className="text-lg font-bold text-slate-900">
              {isAuthenticated ? 'Student Account' : 'Link Progress to Account'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {isAuthenticated && user ? (
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs space-y-1">
              <div className="font-semibold text-slate-900">{user.displayName}</div>
              <div className="text-slate-700 font-mono">
                @{user.username} · {user.email}
              </div>
              <div className="text-emerald-800 font-medium pt-1">
                {attempts.length} simulation attempt{attempts.length === 1 ? '' : 's'} linked to this account
              </div>
            </div>

            <div>
              <label htmlFor="profile-display-name" className="block text-xs font-medium text-slate-800 mb-1">
                Display Name
              </label>
              <input
                id="profile-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
              />
            </div>

            <div>
              <label htmlFor="profile-grade-level" className="block text-xs font-medium text-slate-800 mb-1">
                Grade Level (High School / Intermediate)
              </label>
              <select
                id="profile-grade-level"
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-700"
              >
                <option value="9">Grade 9</option>
                <option value="10">Grade 10</option>
                <option value="11">Grade 11 (Intermediate Year 1)</option>
                <option value="12">Grade 12 (Intermediate Year 2)</option>
              </select>
            </div>

            <div>
              <div id="profile-fav-subjects-label" className="block text-xs font-medium text-slate-800 mb-1.5">
                Favorite School Subjects
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-labelledby="profile-fav-subjects-label">
                {ALL_SUBJECTS.map((subj) => {
                  const active = favoriteSubjects.includes(subj);
                  return (
                    <button
                      key={subj}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSubject(subj)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                        active
                          ? 'bg-sky-700 border-sky-700 text-white'
                          : 'bg-white border-slate-300 text-slate-800 hover:border-slate-400'
                      }`}
                    >
                      {subj}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs text-rose-800 font-medium">
                {error}
              </p>
            )}
            {successMsg && (
              <p role="status" aria-live="polite" className="text-xs text-emerald-800 flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> {successMsg}
              </p>
            )}

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={async () => {
                  await logoutAccount();
                  announce('Signed out of student account');
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Sign Out
              </button>
              <button
                type="submit"
                disabled={isSyncing}
                className="px-4 py-2 text-xs font-medium bg-sky-700 text-white rounded-lg hover:bg-sky-800 disabled:opacity-50"
              >
                {isSyncing ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4">
            <div
              className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-4"
              role="tablist"
              aria-label="Account sign in or create account"
            >
              <button
                ref={registerTabRef}
                id="tab-register"
                type="button"
                role="tab"
                tabIndex={mode === 'register' ? 0 : -1}
                aria-selected={mode === 'register'}
                aria-controls="account-auth-panel"
                onKeyDown={handleTabKeyDown}
                onClick={() => { setMode('register'); setError(''); }}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                  mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-700'
                }`}
              >
                Create Account
              </button>
              <button
                ref={loginTabRef}
                id="tab-login"
                type="button"
                role="tab"
                tabIndex={mode === 'login' ? 0 : -1}
                aria-selected={mode === 'login'}
                aria-controls="account-auth-panel"
                onKeyDown={handleTabKeyDown}
                onClick={() => { setMode('login'); setError(''); }}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                  mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-700'
                }`}
              >
                Sign In
              </button>
            </div>

            <div
              id="account-auth-panel"
              role="tabpanel"
              aria-labelledby={mode === 'register' ? 'tab-register' : 'tab-login'}
            >
              {attempts.length > 0 && (
                <div className="mb-4 p-3 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-900">
                  Your {attempts.length} completed guest simulation{attempts.length === 1 ? '' : 's'} will automatically link to your account once you sign in.
                </div>
              )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'login' ? (
                <>
                  <div>
                    <label htmlFor="login-identifier" className="block text-xs font-medium text-slate-800 mb-1">
                      Username or Email
                    </label>
                    <input
                      id="login-identifier"
                      type="text"
                      required
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="student_name or you@school.edu"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="login-password" className="block text-xs font-medium text-slate-800 mb-1">
                      Password
                    </label>
                    <input
                      id="login-password"
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="reg-display-name" className="block text-xs font-medium text-slate-800 mb-1">
                        Full Name
                      </label>
                      <input
                        id="reg-display-name"
                        type="text"
                        required
                        autoComplete="name"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Aarav Patel"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-username" className="block text-xs font-medium text-slate-800 mb-1">
                        Username
                      </label>
                      <input
                        id="reg-username"
                        type="text"
                        required
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="aarav_p"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="reg-email" className="block text-xs font-medium text-slate-800 mb-1">
                      Student Email
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@example.edu"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="reg-password" className="block text-xs font-medium text-slate-800 mb-1">
                        Password (6+ chars)
                      </label>
                      <input
                        id="reg-password"
                        type="password"
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-grade" className="block text-xs font-medium text-slate-800 mb-1">
                        Grade
                      </label>
                      <select
                        id="reg-grade"
                        value={gradeLevel}
                        onChange={(e) => setGradeLevel(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-700"
                      >
                        <option value="9">Grade 9</option>
                        <option value="10">Grade 10</option>
                        <option value="11">Grade 11</option>
                        <option value="12">Grade 12</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <div id="reg-fav-subjects-label" className="block text-xs font-medium text-slate-800 mb-1.5">
                      School Subjects You Enjoy
                    </div>
                    <div className="flex flex-wrap gap-1.5" role="group" aria-labelledby="reg-fav-subjects-label">
                      {ALL_SUBJECTS.map((subj) => {
                        const active = favoriteSubjects.includes(subj);
                        return (
                          <button
                            key={subj}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleSubject(subj)}
                            className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                              active
                                ? 'bg-sky-700 border-sky-700 text-white'
                                : 'bg-white border-slate-300 text-slate-800'
                            }`}
                          >
                            {subj}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {error && (
                <p role="alert" className="text-xs text-rose-800 font-medium">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isSyncing}
                className="w-full py-2.5 text-sm font-medium bg-sky-700 text-white rounded-lg hover:bg-sky-800 disabled:opacity-50 transition-colors"
              >
                {isSyncing
                  ? 'Connecting...'
                  : mode === 'register'
                  ? 'Create Account & Link Progress'
                  : 'Sign In to Account'}
              </button>
            </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
