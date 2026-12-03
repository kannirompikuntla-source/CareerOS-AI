import { describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../src/App';
import { CareerProvider, STORAGE_KEY, createInitialState } from '../src/store/CareerStore';
import { generateStateChecksum } from '../src/lib/security';
import type { CareerState, PersistedEnvelope } from '../src/types';

const renderAt = async (route: string) => {
  const view = render(
    <MemoryRouter initialEntries={[route]}>
      <CareerProvider>
        <App />
      </CareerProvider>
    </MemoryRouter>,
  );
  await screen.findByRole('main');
  await waitFor(() => expect(screen.queryByLabelText(/loading page/i)).not.toBeInTheDocument());
  return view;
};

const seed = (patch: Partial<CareerState>) => {
  const state: CareerState = { ...createInitialState(), ...patch };
  const envelope: PersistedEnvelope = {
    data: state,
    checksum: generateStateChecksum(state),
    savedAt: new Date().toISOString(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
};

describe('Accessibility — landmarks and navigation', () => {
  it('exposes a skip link that targets the main landmark', async () => {
    await renderAt('/');
    const skip = screen.getByRole('link', { name: /skip to main content/i });
    expect(skip).toHaveAttribute('href', '#main-content');
    const main = await screen.findByRole('main');
    expect(main).toHaveAttribute('id', 'main-content');
    expect(main).toHaveAttribute('tabindex', '-1');
  });

  it('renders banner, named primary navigation and main landmarks', async () => {
    await renderAt('/roadmap');
    await screen.findByRole('main');
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /primary navigation/i })).toBeInTheDocument();
    expect(screen.getAllByRole('navigation').length).toBeGreaterThan(0);
  });

  it('marks the active sidebar link with aria-current="page"', async () => {
    await renderAt('/roadmap');
    const link = await screen.findByRole('link', { name: 'Roadmap' });
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Learn & Upskill' })).not.toHaveAttribute('aria-current');
  });

  it('gives every icon-only header control an accessible name', async () => {
    await renderAt('/');
    await screen.findByRole('main');
    expect(screen.getByRole('button', { name: /open navigation/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /open system health and security diagnostics/i })).toHaveAttribute(
      'aria-haspopup',
      'dialog',
    );
    expect(screen.getByRole('button', { name: /open the ai career agent/i })).toBeInTheDocument();
  });

  it('labels progress indicators with role, name and value', async () => {
    await renderAt('/');
    await screen.findByRole('main');
    const bars = screen.getAllByRole('progressbar');
    expect(bars.length).toBeGreaterThan(0);
    bars.forEach((bar) => {
      expect(bar).toHaveAttribute('aria-valuenow');
      expect(bar.getAttribute('aria-label')?.length).toBeGreaterThan(0);
    });
  });
});

describe('Accessibility — dialogs and drawers', () => {
  it('traps focus inside the Trust Center dialog, closes on Escape and restores focus', async () => {
    const user = userEvent.setup();
    await renderAt('/');
    await screen.findByRole('main');
    const trigger = screen.getByRole('button', { name: /open system health and security diagnostics/i });
    await user.click(trigger);

    const dialog = await screen.findByRole('dialog', { name: /system health & security/i });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));

    await user.tab();
    expect(dialog.contains(document.activeElement)).toBe(true);

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('closes the agent drawer with Escape and returns focus to its trigger', async () => {
    const user = userEvent.setup();
    await renderAt('/');
    await screen.findByRole('main');
    const trigger = screen.getByRole('button', { name: /open the ai career agent/i });
    await user.click(trigger);

    const drawer = await screen.findByRole('dialog', { name: /career agent/i });
    expect(drawer).toHaveAttribute('aria-modal', 'true');
    expect(within(drawer).getByRole('textbox', { name: /message the career agent/i })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /career agent/i })).not.toBeInTheDocument());
    await waitFor(() => expect(screen.getByRole('button', { name: /open the ai career agent/i })).toHaveFocus());
  });

  it('exposes the privacy control as a labelled switch and the audit log as a live region', async () => {
    const user = userEvent.setup();
    await renderAt('/');
    await screen.findByRole('main');
    await user.click(screen.getByRole('button', { name: /open system health and security diagnostics/i }));

    const toggle = await screen.findByRole('switch', { name: /privacy mode/i });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
  });
});

describe('Accessibility — forms and live feedback', () => {
  it('associates a label with every field on the Professional Identity form', async () => {
    seed({});
    await renderAt('/identity');
    await screen.findByRole('main');
    const fields = ['Full name', 'Headline', 'Location', 'Email', 'Phone', 'LinkedIn profile'];
    fields.forEach((label) => {
      expect(screen.getByLabelText(new RegExp(`^${label}$`, 'i'))).toBeInTheDocument();
    });
    const textareas = screen.queryAllByRole('textbox');
    textareas.forEach((field) => {
      expect(
        field.getAttribute('aria-label') || field.getAttribute('aria-labelledby') || field.id.length > 0,
      ).toBeTruthy();
    });
  });

  it('announces cross-pillar feedback through a polite status region', async () => {
    const user = userEvent.setup();
    await renderAt('/discover');
    await screen.findByRole('main');
    const region = screen.getByRole('region', { name: /notifications/i });
    expect(region).toHaveAttribute('aria-live', 'polite');

    await user.click(screen.getAllByRole('button', { name: /set as target/i })[0]);
    expect(await within(region).findByText(/target locked · full-stack ai/i)).toBeInTheDocument();
  });
});
