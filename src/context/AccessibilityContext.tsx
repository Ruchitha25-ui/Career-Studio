import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

export type TextScale = 'default' | 'large' | 'xlarge';

export interface AccessibilityPreferences {
  textScale: TextScale;
  highContrast: boolean;
  reduceMotion: boolean;
}

const STORAGE_KEY = 'career_studio_a11y_prefs_v1';

const DEFAULT_PREFS: AccessibilityPreferences = {
  textScale: 'default',
  highContrast: false,
  reduceMotion: false,
};

function readInitialPrefs(): AccessibilityPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AccessibilityPreferences>;
      return {
        textScale:
          parsed.textScale === 'large' || parsed.textScale === 'xlarge'
            ? parsed.textScale
            : 'default',
        highContrast: Boolean(parsed.highContrast),
        reduceMotion: Boolean(parsed.reduceMotion),
      };
    }
  } catch {
    // Ignore storage read errors
  }

  const osReduceMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return {
    ...DEFAULT_PREFS,
    reduceMotion: osReduceMotion,
  };
}

interface AccessibilityContextValue extends AccessibilityPreferences {
  setTextScale: (scale: TextScale) => void;
  setHighContrast: (enabled: boolean) => void;
  setReduceMotion: (enabled: boolean) => void;
  resetPreferences: () => void;
  announce: (message: string) => void;
  scrollBehavior: ScrollBehavior;
}

const AccessibilityContext = createContext<AccessibilityContextValue | undefined>(undefined);

const TEXT_SCALE_PERCENT: Record<TextScale, string> = {
  default: '100%',
  large: '112.5%',
  xlarge: '125%',
};

export function AccessibilityProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<AccessibilityPreferences>(readInitialPrefs);
  const [announcement, setAnnouncement] = useState('');
  const announceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.style.fontSize = TEXT_SCALE_PERCENT[prefs.textScale];

    if (prefs.highContrast) {
      root.classList.add('a11y-high-contrast');
      root.setAttribute('data-high-contrast', 'true');
    } else {
      root.classList.remove('a11y-high-contrast');
      root.removeAttribute('data-high-contrast');
    }

    if (prefs.reduceMotion) {
      root.classList.add('a11y-reduce-motion');
      root.setAttribute('data-reduce-motion', 'true');
    } else {
      root.classList.remove('a11y-reduce-motion');
      root.removeAttribute('data-reduce-motion');
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage write errors
    }
  }, [prefs]);

  useEffect(() => {
    return () => {
      if (announceTimerRef.current !== null) {
        window.clearTimeout(announceTimerRef.current);
      }
    };
  }, []);

  const announce = useCallback((message: string) => {
    const trimmed = message.trim();
    if (!trimmed) return;
    if (announceTimerRef.current !== null) {
      window.clearTimeout(announceTimerRef.current);
    }
    setAnnouncement('');
    announceTimerRef.current = window.setTimeout(() => {
      setAnnouncement(trimmed);
    }, 20);
  }, []);

  const setTextScale = useCallback(
    (textScale: TextScale) => {
      setPrefs((prev) => ({ ...prev, textScale }));
      const label =
        textScale === 'default' ? 'Default 100%' : textScale === 'large' ? 'Large 112%' : 'Extra Large 125%';
      announce(`Text size set to ${label}`);
    },
    [announce]
  );

  const setHighContrast = useCallback(
    (highContrast: boolean) => {
      setPrefs((prev) => ({ ...prev, highContrast }));
      announce(`High contrast mode ${highContrast ? 'enabled' : 'disabled'}`);
    },
    [announce]
  );

  const setReduceMotion = useCallback(
    (reduceMotion: boolean) => {
      setPrefs((prev) => ({ ...prev, reduceMotion }));
      announce(`Reduced motion ${reduceMotion ? 'enabled' : 'disabled'}`);
    },
    [announce]
  );

  const resetPreferences = useCallback(() => {
    setPrefs(DEFAULT_PREFS);
    announce('Accessibility display settings reset to defaults');
  }, [announce]);

  const value = useMemo<AccessibilityContextValue>(
    () => ({
      ...prefs,
      setTextScale,
      setHighContrast,
      setReduceMotion,
      resetPreferences,
      announce,
      scrollBehavior: prefs.reduceMotion ? 'auto' : 'smooth',
    }),
    [prefs, setTextScale, setHighContrast, setReduceMotion, resetPreferences, announce]
  );

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-testid="a11y-live-announcer"
        className="sr-only"
      >
        {announcement}
      </div>
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility must be used inside AccessibilityProvider');
  }
  return ctx;
}
