// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';

describe('Career Studio UI, Navigation & Accessibility', () => {
  beforeEach(() => {
    localStorage.clear();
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

  it('renders accessible skip link, 3-step start guide, and all 8 career cards', async () => {
    render(<App />);

    const skipLink = screen.getByRole('link', { name: /skip to main content/i });
    expect(skipLink).toHaveAttribute('href', '#main-content');

    expect(screen.getByText('Pick a Career or Subject')).toBeInTheDocument();
    expect(screen.getByText('Follow the 3-Step Lab')).toBeInTheDocument();
    expect(screen.getByText('See Your Match & Progress')).toBeInTheDocument();

    const articles = screen.getAllByRole('article');
    expect(articles).toHaveLength(8);
  });

  it('filters career cards by school subject with aria-pressed state', () => {
    render(<App />);

    const filterGroup = screen.getByRole('group', { name: /filter careers by school subject/i });
    const bioButton = within(filterGroup).getByRole('button', { name: 'Biology' });
    fireEvent.click(bioButton);

    expect(bioButton).toHaveAttribute('aria-pressed', 'true');
    const articles = screen.getAllByRole('article');
    expect(articles).toHaveLength(2);
    expect(screen.getByText('Doctor')).toBeInTheDocument();
    expect(screen.getByText('Biotech Researcher')).toBeInTheDocument();
  });

  it('navigates across the 3 primary tabs and updates aria-current', async () => {
    render(<App />);

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
    const subjectsTab = within(nav).getByRole('button', { name: 'School Subjects' });
    const progressTab = within(nav).getByRole('button', { name: 'My Progress & Match' });

    fireEvent.click(subjectsTab);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /See Where Your School Subjects Lead/i })).toBeInTheDocument();
    });
    expect(subjectsTab).toHaveAttribute('aria-current', 'page');

    fireEvent.click(progressTab);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /My Progress & Career Match/i })).toBeInTheDocument();
    });
    expect(progressTab).toHaveAttribute('aria-current', 'page');
  });

  it('opens the Doctor simulation lazily and allows completing a clinical case', async () => {
    render(<App />);

    const doctorCard = screen.getByRole('heading', { name: 'Doctor' }).closest('article');
    expect(doctorCard).not.toBeNull();
    const tryBtn = within(doctorCard!).getByRole('button', { name: /try lab/i });
    fireEvent.click(tryBtn);

    await waitFor(() => {
      expect(screen.getByText(/Case 01: Acute Respiratory Distress/i)).toBeInTheDocument();
    });

    const spirometryBtn = screen.getByRole('button', { name: /Peak Expiratory Flow/i });
    fireEvent.click(spirometryBtn);
    expect(spirometryBtn).toHaveAttribute('aria-pressed', 'true');

    const diagBtn = screen.getByRole('button', { name: 'Acute Asthma Exacerbation' });
    const treatBtn = screen.getByRole('button', { name: /Nebulized Albuterol/i });
    fireEvent.click(diagBtn);
    fireEvent.click(treatBtn);

    const submitBtn = screen.getByRole('button', { name: /Confirm Diagnosis & Treat/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/PASS · Clinical Accuracy/i)).toBeInTheDocument();
    });
  });

  it('opens AccountModal with dialog semantics and closes on Escape', async () => {
    render(<App />);

    const signInBtn = screen.getByRole('button', { name: /Account|Sign In/i });
    fireEvent.click(signInBtn);

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');

    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });
});
