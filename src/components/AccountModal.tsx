import React, { useState } from 'react';
import { CheckCircle2, LogOut, User, X } from 'lucide-react';
import { useStudent } from '../context/StudentContext';
import { ALL_SUBJECTS } from '../utils/alignment';
import type { SchoolSubject } from '../types/career';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
}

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
      setSuccessMsg('Profile and subject preferences updated.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-sky-600" />
            <h2 id="account-modal-title" className="text-lg font-bold text-slate-900">
              {isAuthenticated ? 'Student Account' : 'Link Progress to Account'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isAuthenticated && user ? (
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs space-y-1">
              <div className="font-semibold text-slate-900">{user.displayName}</div>
              <div className="text-slate-600 font-mono">
                @{user.username} · {user.email}
              </div>
              <div className="text-emerald-700 font-medium pt-1">
                {attempts.length} simulation attempt{attempts.length === 1 ? '' : 's'} linked to this account
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Display Name
              </label>
              <input
                type="text"
                defaultValue={user.displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Grade Level (High School / Intermediate)
              </label>
              <select
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-sky-600"
              >
                <option value="9">Grade 9</option>
                <option value="10">Grade 10</option>
                <option value="11">Grade 11 (Intermediate Year 1)</option>
                <option value="12">Grade 12 (Intermediate Year 2)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Favorite School Subjects
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ALL_SUBJECTS.map((subj) => {
                  const active = favoriteSubjects.includes(subj);
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => toggleSubject(subj)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                        active
                          ? 'bg-sky-600 border-sky-600 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {subj}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && <p className="text-xs text-rose-700">{error}</p>}
            {successMsg && (
              <p className="text-xs text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> {successMsg}
              </p>
            )}

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={async () => {
                  await logoutAccount();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
              <button
                type="submit"
                disabled={isSyncing}
                className="px-4 py-2 text-xs font-medium bg-sky-600 text-white rounded-lg hover:bg-sky-700 disabled:opacity-50"
              >
                {isSyncing ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4">
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-4">
              <button
                type="button"
                onClick={() => { setMode('register'); setError(''); }}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                  mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); }}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                  mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Sign In
              </button>
            </div>

            {attempts.length > 0 && (
              <div className="mb-4 p-3 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-900">
                Your {attempts.length} completed guest simulation{attempts.length === 1 ? '' : 's'} will automatically link to your account once you sign in.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'login' ? (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Username or Email
                    </label>
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="student_name or you@school.edu"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Aarav Patel"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Username
                      </label>
                      <input
                        type="text"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="aarav_p"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Student Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@example.edu"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Password (6+ chars)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Grade
                      </label>
                      <select
                        value={gradeLevel}
                        onChange={(e) => setGradeLevel(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-sky-600"
                      >
                        <option value="9">Grade 9</option>
                        <option value="10">Grade 10</option>
                        <option value="11">Grade 11</option>
                        <option value="12">Grade 12</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      School Subjects You Enjoy
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {ALL_SUBJECTS.map((subj) => {
                        const active = favoriteSubjects.includes(subj);
                        return (
                          <button
                            key={subj}
                            type="button"
                            onClick={() => toggleSubject(subj)}
                            className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                              active
                                ? 'bg-sky-600 border-sky-600 text-white'
                                : 'bg-white border-slate-200 text-slate-700'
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

              {error && <p className="text-xs text-rose-700">{error}</p>}

              <button
                type="submit"
                disabled={isSyncing}
                className="w-full py-2.5 text-sm font-medium bg-sky-600 text-white rounded-lg hover:bg-sky-700 disabled:opacity-50 transition-colors"
              >
                {isSyncing
                  ? 'Connecting...'
                  : mode === 'register'
                  ? 'Create Account & Link Progress'
                  : 'Sign In to Account'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
