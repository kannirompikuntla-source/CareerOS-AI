import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../src/App';
import { AuthProvider } from '../src/auth/AuthContext';
import { CareerProvider } from '../src/store/CareerStore';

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

const baseUser = {
  id: 'u-1',
  name: 'Kanni Rompikuntla',
  email: 'kanni@university.edu',
  avatarUrl: null,
  university: 'JNTU Hyderabad',
  degree: 'B.Tech CSE',
  gradYear: 2027,
  targetRole: 'fullstack-ai',
  headline: 'Final-year CSE student',
  location: 'Hyderabad',
  bio: 'Building AI products.',
  preferences: { interests: ['AI agents'], workMode: 'hybrid', preferredLocations: 'Hyderabad', minSalary: 800000, openToRelocate: true },
  role: 'student',
  provider: 'manus',
  registered: true,
};

const renderAs = (role: 'student' | 'mentor' | 'admin', route: string) => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/auth/config')) return jsonResponse({ googleClientId: null, googleEnabled: false, manusEnabled: true });
      if (url.includes('/api/auth/me')) return jsonResponse({ user: { ...baseUser, role } });
      if (url.includes('/api/mentor/students')) {
        return jsonResponse({ students: [{ ...baseUser, id: 's-2', name: 'Riya Sharma', role: 'student' }] });
      }
      if (url.includes('/api/admin/users')) {
        return jsonResponse({ users: [{ ...baseUser, role }], counts: { total: 1, students: 1, mentors: 0, admins: 0 } });
      }
      if (url.includes('/api/admin/backups')) return jsonResponse({ backups: [], latest: null, retentionDays: 30 });
      return jsonResponse({ ok: true });
    }),
  );
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <CareerProvider>
          <App />
        </CareerProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
};

describe('Role-based access control', () => {
  it('blocks students from the administrator console', async () => {
    renderAs('student', '/admin');
    expect(await screen.findByRole('heading', { name: /access restricted/i })).toBeInTheDocument();
    expect(screen.getByText(/requires admin access/i)).toBeInTheDocument();
  });

  it('lets mentors view the student roster but not administration', async () => {
    renderAs('mentor', '/mentor');
    expect(await screen.findByRole('heading', { name: /students you support/i })).toBeInTheDocument();
    expect(await screen.findByText('Riya Sharma')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /people, roles and backups/i })).not.toBeInTheDocument();
  });

  it('shows profile and career-preference editing on the dashboard', async () => {
    const user = userEvent.setup();
    renderAs('student', '/');
    expect(await screen.findByRole('heading', { name: 'Kanni Rompikuntla' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /edit profile/i }));
    expect(await screen.findByRole('heading', { name: /edit profile & career preferences/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/^University or college$/i)).toHaveValue('JNTU Hyderabad');
    expect(screen.getByLabelText(/^Preferred work mode$/i)).toHaveValue('hybrid');
    expect(screen.getByRole('switch', { name: /open to relocating/i })).toHaveAttribute('aria-checked', 'true');
  });
});
