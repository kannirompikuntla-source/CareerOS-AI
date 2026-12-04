import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../src/App';
import { AuthProvider } from '../src/auth/AuthContext';

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const renderWithAuth = (route: string) =>
  render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/auth/config')) {
        return jsonResponse({ googleClientId: null, googleEnabled: false, manusEnabled: true });
      }
      if (url.includes('/api/auth/me')) return jsonResponse({ user: null });
      return jsonResponse({ ok: true });
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Student authentication', () => {
  it('redirects anonymous visitors to the sign-in page when auth is enabled', async () => {
    renderWithAuth('/');
    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /sign in/i })).toHaveAttribute('aria-selected', 'true');
  });

  it('switches between sign-in and sign-up and explains the Google setup state', async () => {
    const user = userEvent.setup();
    renderWithAuth('/login');
    await screen.findByRole('heading', { name: /welcome back/i });

    expect(screen.getByRole('button', { name: /continue with google \(not configured yet\)/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /continue with manus account/i })).toBeEnabled();

    await user.click(screen.getByRole('tab', { name: /sign up/i }));
    expect(screen.getByRole('heading', { name: /create your student account/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign up with manus account/i })).toBeEnabled();
    expect(screen.getByRole('tab', { name: /sign up/i })).toHaveAttribute('aria-selected', 'true');
  });

  it('sends unauthenticated visitors on /onboarding back to sign-in', async () => {
    renderWithAuth('/onboarding');
    await waitFor(() => expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument());
  });
});
