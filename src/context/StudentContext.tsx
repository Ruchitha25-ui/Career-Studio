import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type {
  CareerStat,
  SchoolSubject,
  SimulationAttempt,
  SimulationCompletionPayload,
  StudentProfile,
} from '../types/career';
import { computeCareerStatsFromAttempts } from '../utils/alignment';

interface AuthResult {
  ok: boolean;
  error?: string;
}

interface StudentContextValue {
  user: StudentProfile | null;
  isAuthenticated: boolean;
  isSyncing: boolean;
  attempts: SimulationAttempt[];
  careerStats: Record<string, CareerStat>;
  guestFavoriteSubjects: SchoolSubject[];
  guestGradeLevel: string;
  setGuestPreferences: (gradeLevel: string, subjects: SchoolSubject[]) => void;
  registerAccount: (input: {
    username: string;
    email: string;
    displayName: string;
    password: string;
    gradeLevel: string;
    favoriteSubjects: SchoolSubject[];
  }) => Promise<AuthResult>;
  loginAccount: (identifier: string, password: string) => Promise<AuthResult>;
  logoutAccount: () => Promise<void>;
  updateProfile: (input: {
    displayName?: string;
    gradeLevel?: string;
    favoriteSubjects?: SchoolSubject[];
  }) => Promise<AuthResult>;
  recordSimulationAttempt: (
    payload: SimulationCompletionPayload,
    interestRating: number
  ) => Promise<{ savedToCloud: boolean }>;
  importBackupAttempts: (rawJson: string) => Promise<{ ok: boolean; count: number; error?: string }>;
  exportProgressJson: () => string;
}

const StudentContext = createContext<StudentContextValue | null>(null);

export function StudentProvider({ children }: { children: React.ReactNode }) {
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<StudentProfile | null>(null);
  const [serverAttempts, setServerAttempts] = useState<SimulationAttempt[]>([]);
  const [serverStats, setServerStats] = useState<Record<string, CareerStat>>({});

  const [guestAttempts, setGuestAttempts] = useState<SimulationAttempt[]>([]);
  const [guestFavoriteSubjects, setGuestFavoriteSubjects] = useState<SchoolSubject[]>([
    'Physics',
    'Mathematics',
  ]);
  const [guestGradeLevel, setGuestGradeLevel] = useState<string>('11');
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const attempts = user ? serverAttempts : guestAttempts;
  const careerStats = useMemo(() => {
    return user ? serverStats : computeCareerStatsFromAttempts(guestAttempts);
  }, [user, serverStats, guestAttempts]);

  const setGuestPreferences = useCallback((gradeLevel: string, subjects: SchoolSubject[]) => {
    setGuestGradeLevel(gradeLevel);
    setGuestFavoriteSubjects(subjects);
  }, []);

  const syncGuestToServer = useCallback(
    async (token: string, pendingGuest: SimulationAttempt[]) => {
      if (pendingGuest.length === 0) return null;
      const res = await fetch('/api/attempts/sync-guest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ attempts: pendingGuest }),
      });
      if (!res.ok) return null;
      return (await res.json()) as {
        attempts: SimulationAttempt[];
        careerStats: Record<string, CareerStat>;
      };
    },
    []
  );

  const registerAccount: StudentContextValue['registerAccount'] = useCallback(
    async (input) => {
      setIsSyncing(true);
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          error?: string;
          token?: string;
          user?: StudentProfile;
          attempts?: SimulationAttempt[];
          careerStats?: Record<string, CareerStat>;
        };
        if (!res.ok || !data.token || !data.user) {
          return { ok: false, error: data.error || 'Could not create account.' };
        }

        let finalAttempts = data.attempts || [];
        let finalStats = data.careerStats || {};
        if (guestAttempts.length > 0) {
          const synced = await syncGuestToServer(data.token, guestAttempts);
          if (synced) {
            finalAttempts = synced.attempts;
            finalStats = synced.careerStats;
            setGuestAttempts([]);
          }
        }

        setAuthToken(data.token);
        setUser(data.user);
        setServerAttempts(finalAttempts);
        setServerStats(finalStats);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while creating account.' };
      } finally {
        setIsSyncing(false);
      }
    },
    [guestAttempts, syncGuestToServer]
  );

  const loginAccount: StudentContextValue['loginAccount'] = useCallback(
    async (identifier, password) => {
      setIsSyncing(true);
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier, password }),
        });
        const data = (await res.json()) as {
          error?: string;
          token?: string;
          user?: StudentProfile;
          attempts?: SimulationAttempt[];
          careerStats?: Record<string, CareerStat>;
        };
        if (!res.ok || !data.token || !data.user) {
          return { ok: false, error: data.error || 'Invalid credentials.' };
        }

        let finalAttempts = data.attempts || [];
        let finalStats = data.careerStats || {};
        if (guestAttempts.length > 0) {
          const synced = await syncGuestToServer(data.token, guestAttempts);
          if (synced) {
            finalAttempts = synced.attempts;
            finalStats = synced.careerStats;
            setGuestAttempts([]);
          }
        }

        setAuthToken(data.token);
        setUser(data.user);
        setServerAttempts(finalAttempts);
        setServerStats(finalStats);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while signing in.' };
      } finally {
        setIsSyncing(false);
      }
    },
    [guestAttempts, syncGuestToServer]
  );

  const logoutAccount = useCallback(async () => {
    if (authToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      } catch {
        // Best-effort token revocation
      }
    }
    setAuthToken(null);
    setUser(null);
    setServerAttempts([]);
    setServerStats({});
  }, [authToken]);

  const updateProfile: StudentContextValue['updateProfile'] = useCallback(
    async (input) => {
      if (!authToken || !user) {
        if (input.gradeLevel) setGuestGradeLevel(input.gradeLevel);
        if (input.favoriteSubjects) setGuestFavoriteSubjects(input.favoriteSubjects);
        return { ok: true };
      }
      setIsSyncing(true);
      try {
        const res = await fetch('/api/me/profile', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as { user?: StudentProfile; error?: string };
        if (!res.ok || !data.user) {
          return { ok: false, error: data.error || 'Could not update profile.' };
        }
        setUser(data.user);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error updating profile.' };
      } finally {
        setIsSyncing(false);
      }
    },
    [authToken, user]
  );

  const recordSimulationAttempt: StudentContextValue['recordSimulationAttempt'] = useCallback(
    async (payload, interestRating) => {
      if (authToken && user) {
        setIsSyncing(true);
        try {
          const res = await fetch('/api/attempts', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              ...payload,
              interestRating,
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              attempts: SimulationAttempt[];
              careerStats: Record<string, CareerStat>;
            };
            setServerAttempts(data.attempts);
            setServerStats(data.careerStats);
            return { savedToCloud: true };
          }
        } catch {
          // Fall back to local guest list if transient offline error
        } finally {
          setIsSyncing(false);
        }
      }

      const localAttempt: SimulationAttempt = {
        id: `guest_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        careerId: payload.careerId,
        level: payload.level,
        proficiencyScore: payload.proficiencyScore,
        interestRating,
        durationSeconds: payload.durationSeconds,
        subjectsPracticed: payload.subjectsPracticed,
        summaryNote: payload.summaryNote,
        completedAt: new Date().toISOString(),
      };
      setGuestAttempts((prev) => [...prev, localAttempt]);
      return { savedToCloud: false };
    },
    [authToken, user]
  );

  const importBackupAttempts: StudentContextValue['importBackupAttempts'] = useCallback(
    async (rawJson) => {
      try {
        const parsed = JSON.parse(rawJson) as { attempts?: SimulationAttempt[] };
        if (!parsed || !Array.isArray(parsed.attempts)) {
          return { ok: false, count: 0, error: 'Invalid backup format: missing attempts array.' };
        }
        const valid = parsed.attempts.filter(
          (a) =>
            a &&
            typeof a.careerId === 'string' &&
            typeof a.proficiencyScore === 'number' &&
            typeof a.interestRating === 'number'
        );
        if (valid.length === 0) {
          return { ok: false, count: 0, error: 'No valid simulation attempts found in file.' };
        }
        if (authToken && user) {
          const synced = await syncGuestToServer(authToken, valid);
          if (synced) {
            setServerAttempts(synced.attempts);
            setServerStats(synced.careerStats);
            return { ok: true, count: valid.length };
          }
        }
        setGuestAttempts((prev) => [...prev, ...valid]);
        return { ok: true, count: valid.length };
      } catch {
        return { ok: false, count: 0, error: 'Could not parse JSON backup file.' };
      }
    },
    [authToken, user, syncGuestToServer]
  );

  const exportProgressJson = useCallback(() => {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        account: user
          ? {
              username: user.username,
              displayName: user.displayName,
              gradeLevel: user.gradeLevel,
              favoriteSubjects: user.favoriteSubjects,
            }
          : {
              mode: 'guest',
              gradeLevel: guestGradeLevel,
              favoriteSubjects: guestFavoriteSubjects,
            },
        attempts,
      },
      null,
      2
    );
  }, [user, guestGradeLevel, guestFavoriteSubjects, attempts]);

  const value: StudentContextValue = {
    user,
    isAuthenticated: Boolean(user && authToken),
    isSyncing,
    attempts,
    careerStats,
    guestFavoriteSubjects,
    guestGradeLevel,
    setGuestPreferences,
    registerAccount,
    loginAccount,
    logoutAccount,
    updateProfile,
    recordSimulationAttempt,
    importBackupAttempts,
    exportProgressJson,
  };

  return <StudentContext.Provider value={value}>{children}</StudentContext.Provider>;
}

export function useStudent() {
  const ctx = useContext(StudentContext);
  if (!ctx) throw new Error('useStudent must be used inside StudentProvider');
  return ctx;
}
