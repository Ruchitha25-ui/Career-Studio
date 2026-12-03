// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { AccessibilityProvider } from '../src/context/AccessibilityContext';
import { StudentProvider } from '../src/context/StudentContext';
import SubjectsExplorer from '../src/components/SubjectsExplorer';
import ProgressDashboard from '../src/components/ProgressDashboard';
import ArchitectSim from '../src/components/simulations/ArchitectSim';
import BiotechSim from '../src/components/simulations/BiotechSim';
import ChipDesignerSim from '../src/components/simulations/ChipDesignerSim';
import DoctorSim from '../src/components/simulations/DoctorSim';
import AerospaceSim from '../src/components/simulations/AerospaceSim';
import MechanicalSim from '../src/components/simulations/MechanicalSim';
import ElectricianSim from '../src/components/simulations/ElectricianSim';
import SoftwareSim from '../src/components/simulations/SoftwareSim';

async function expectNoA11yViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    runOnly: {
      type: 'tag',
      values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    },
    rules: {
      // jsdom does not compute CSS layout/canvas color pixels
      'color-contrast': { enabled: false },
    },
  });

  const formatted = results.violations.map(
    (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`
  );
  expect(formatted).toEqual([]);
}

describe('Automated WCAG 2.1 AA Accessibility Audits & Keyboard Behavior', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.style.fontSize = '';
    document.documentElement.classList.remove('a11y-high-contrast', 'a11y-reduce-motion');
    document.documentElement.removeAttribute('data-high-contrast');
    document.documentElement.removeAttribute('data-reduce-motion');
    window.scrollTo = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 401,
        json: async () => ({ error: 'Authentication required.' }),
      }))
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('passes axe-core WCAG 2.1 AA audit on full App Explore view and Accessibility Toolbar', async () => {
    const { container } = render(<App />);

    await expectNoA11yViolations(container);

    const a11yToggle = screen.getByRole('button', { name: /Display & Accessibility/i });
    fireEvent.click(a11yToggle);
    expect(a11yToggle).toHaveAttribute('aria-expanded', 'true');

    await expectNoA11yViolations(container);
  });

  it('persists Text Size, High Contrast, and Reduced Motion toggles and resets cleanly', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Display & Accessibility/i }));

    fireEvent.click(screen.getByRole('button', { name: /Extra Large/i }));
    expect(document.documentElement.style.fontSize).toBe('125%');

    const contrastBtn = screen.getByRole('button', { name: /High Contrast Mode/i });
    fireEvent.click(contrastBtn);
    expect(contrastBtn).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement).toHaveClass('a11y-high-contrast');

    const motionBtn = screen.getByRole('button', { name: /Reduced Motion/i });
    fireEvent.click(motionBtn);
    expect(motionBtn).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement).toHaveClass('a11y-reduce-motion');

    const saved = JSON.parse(localStorage.getItem('career_studio_a11y_prefs_v1') || '{}');
    expect(saved).toEqual({
      textScale: 'xlarge',
      highContrast: true,
      reduceMotion: true,
    });

    fireEvent.click(screen.getByRole('button', { name: /Reset defaults/i }));
    expect(document.documentElement.style.fontSize).toBe('100%');
    expect(document.documentElement).not.toHaveClass('a11y-high-contrast');
    expect(document.documentElement).not.toHaveClass('a11y-reduce-motion');
  });

  it('moves focus to main workspace and announces route changes politely', async () => {
    render(<App />);

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
    fireEvent.click(within(nav).getByRole('button', { name: 'School Subjects' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /See Where Your School Subjects Lead/i })).toBeInTheDocument();
    });

    const main = screen.getByRole('main');
    expect(document.activeElement).toBe(main);

    await waitFor(() => {
      expect(screen.getByTestId('a11y-live-announcer')).toHaveTextContent('Viewing School Subjects');
    });
  });

  it('traps focus inside AccountModal, switches tabs via Arrow keys, and restores focus on close', async () => {
    const { container } = render(<App />);

    const triggerBtn = screen.getByRole('button', { name: /Account|Sign In/i });
    triggerBtn.focus();
    fireEvent.click(triggerBtn);

    const dialog = await screen.findByRole('dialog');
    await expectNoA11yViolations(container);

    const registerTab = within(dialog).getByRole('tab', { name: 'Create Account' });
    const loginTab = within(dialog).getByRole('tab', { name: 'Sign In' });
    registerTab.focus();
    fireEvent.keyDown(registerTab, { key: 'ArrowRight' });
    expect(loginTab).toHaveAttribute('aria-selected', 'true');
    expect(document.activeElement).toBe(loginTab);

    // Tabbing backward from first focusable wraps to the last focusable inside modal
    const closeBtn = within(dialog).getByRole('button', { name: 'Close modal' });
    closeBtn.focus();
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    const submitBtn = within(dialog).getByRole('button', { name: 'Sign In to Account' });
    expect(document.activeElement).toBe(submitBtn);

    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(document.activeElement).toBe(triggerBtn);
  });

  it('passes axe-core audit on School Subjects and Progress Dashboard (empty and populated)', async () => {
    localStorage.setItem(
      'career_studio_guest_v2',
      JSON.stringify({
        favoriteSubjects: ['Physics', 'Computer Science'],
        attempts: [
          {
            id: 'att-1',
            careerId: 'doctor',
            level: 1,
            proficiencyScore: 92,
            interestRating: 5,
            durationSeconds: 45,
            subjectsPracticed: ['Biology', 'Chemistry'],
            completedAt: new Date().toISOString(),
            summaryNote: 'Case 01 complete',
          },
        ],
      })
    );

    const subjectsRender = render(
      <AccessibilityProvider>
        <StudentProvider>
          <SubjectsExplorer onSelectCareer={vi.fn()} />
        </StudentProvider>
      </AccessibilityProvider>
    );
    await expectNoA11yViolations(subjectsRender.container);
    subjectsRender.unmount();

    const dashboardRender = render(
      <AccessibilityProvider>
        <StudentProvider>
          <ProgressDashboard onSelectCareer={vi.fn()} onOpenAccount={vi.fn()} />
        </StudentProvider>
      </AccessibilityProvider>
    );
    await expectNoA11yViolations(dashboardRender.container);
  });

  it('supports 2D arrow-key navigation in ArchitectSim and passes axe-core across all 8 simulations', async () => {
    const archRender = render(<ArchitectSim onComplete={vi.fn()} />);
    await expectNoA11yViolations(archRender.container);

    const cell00 = screen.getByRole('gridcell', { name: /Row 1 Column 1/i });
    const cell01 = screen.getByRole('gridcell', { name: /Row 1 Column 2/i });
    const cell11 = screen.getByRole('gridcell', { name: /Row 2 Column 2/i });

    cell00.focus();
    fireEvent.keyDown(cell00, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(cell01);

    fireEvent.keyDown(cell01, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(cell11);
    archRender.unmount();

    const bioRender = render(<BiotechSim onComplete={vi.fn()} />);
    await expectNoA11yViolations(bioRender.container);
    const pos1 = screen.getByRole('button', { name: /Position 1,/i });
    const pos2 = screen.getByRole('button', { name: /Position 2,/i });
    pos1.focus();
    fireEvent.keyDown(pos1, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(pos2);
    bioRender.unmount();

    const sims = [
      <DoctorSim key="doc" onComplete={vi.fn()} />,
      <SoftwareSim key="soft" onComplete={vi.fn()} />,
      <MechanicalSim key="mech" onComplete={vi.fn()} />,
      <ElectricianSim key="elec" onComplete={vi.fn()} />,
      <ChipDesignerSim key="chip" onComplete={vi.fn()} />,
      <AerospaceSim key="aero" onComplete={vi.fn()} />,
    ];

    for (const sim of sims) {
      const { container, unmount } = render(sim);
      await expectNoA11yViolations(container);
      unmount();
    }
  });
});
