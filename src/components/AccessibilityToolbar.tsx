import { useEffect, useRef, useState } from 'react';
import { Accessibility, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { useAccessibility, type TextScale } from '../context/AccessibilityContext';

const TEXT_OPTIONS: { id: TextScale; label: string; hint: string }[] = [
  { id: 'default', label: 'Default', hint: '100%' },
  { id: 'large', label: 'Large', hint: '112%' },
  { id: 'xlarge', label: 'Extra Large', hint: '125%' },
];

export default function AccessibilityToolbar() {
  const {
    textScale,
    highContrast,
    reduceMotion,
    setTextScale,
    setHighContrast,
    setReduceMotion,
    resetPreferences,
  } = useAccessibility();

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleMouseDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, [open]);

  const hasCustomPrefs = textScale !== 'default' || highContrast || reduceMotion;

  const activeSummaryParts: string[] = [];
  if (textScale === 'large') activeSummaryParts.push('Text 112%');
  if (textScale === 'xlarge') activeSummaryParts.push('Text 125%');
  if (highContrast) activeSummaryParts.push('High Contrast');
  if (reduceMotion) activeSummaryParts.push('Reduced Motion');

  return (
    <div ref={containerRef} className="relative mb-6 flex flex-wrap items-center justify-between gap-3">
      <div className="text-xs text-slate-600">
        {hasCustomPrefs ? (
          <span>
            Active display settings:{' '}
            <strong className="text-slate-900">{activeSummaryParts.join(' · ')}</strong>
          </span>
        ) : (
          <span>Keyboard &amp; screen-reader ready · Adjust text size, contrast, or motion anytime</span>
        )}
      </div>

      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls="a11y-toolbar-panel"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
          hasCustomPrefs || open
            ? 'bg-sky-50 border-sky-700 text-sky-900'
            : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
        }`}
      >
        <Accessibility className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
        <span>Display &amp; Accessibility</span>
        {open ? (
          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
        )}
      </button>

      {open && (
        <section
          id="a11y-toolbar-panel"
          aria-label="Display and accessibility settings"
          className="absolute right-0 top-full mt-2 z-40 w-full sm:w-96 bg-white border border-slate-300 rounded-xl shadow-lg p-4 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h2 className="text-sm font-bold text-slate-900">Display &amp; Accessibility</h2>
            <button
              type="button"
              onClick={resetPreferences}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-800 hover:text-sky-950"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Reset defaults</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-800" id="a11y-text-size-label">
              Text Size
            </div>
            <div
              className="grid grid-cols-3 gap-1.5"
              role="group"
              aria-labelledby="a11y-text-size-label"
            >
              {TEXT_OPTIONS.map((opt) => {
                const active = textScale === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTextScale(opt.id)}
                    className={`px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors flex flex-col items-center ${
                      active
                        ? 'bg-sky-700 border-sky-700 text-white'
                        : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className={`text-[11px] font-mono ${active ? 'text-sky-100' : 'text-slate-600'}`}>
                      {opt.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5 pt-1 border-t border-slate-100">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-900">High Contrast Mode</div>
                <div className="text-xs text-slate-600">
                  Sharpens borders, text ink, and keyboard focus rings
                </div>
              </div>
              <button
                type="button"
                aria-pressed={highContrast}
                aria-label="High Contrast Mode"
                onClick={() => setHighContrast(!highContrast)}
                className={`px-3 py-1.5 text-xs font-mono font-semibold rounded-lg border transition-colors shrink-0 ${
                  highContrast
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                }`}
              >
                {highContrast ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-900">Reduced Motion</div>
                <div className="text-xs text-slate-600">
                  Turns off smooth scrolling and hover transitions
                </div>
              </div>
              <button
                type="button"
                aria-pressed={reduceMotion}
                aria-label="Reduced Motion"
                onClick={() => setReduceMotion(!reduceMotion)}
                className={`px-3 py-1.5 text-xs font-mono font-semibold rounded-lg border transition-colors shrink-0 ${
                  reduceMotion
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                }`}
              >
                {reduceMotion ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
