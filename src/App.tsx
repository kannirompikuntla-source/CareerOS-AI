import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { RequireAuth } from './auth/RequireAuth';
import { RequireRole } from './auth/RequireRole';

/**
 * Route-level code splitting: each of the eight pillars (plus overview and
 * resume) ships as its own chunk, keeping the initial bundle small.
 */
const Dashboard = lazy(() => import('./pages/Dashboard').then((module) => ({ default: module.Dashboard })));
const Discover = lazy(() => import('./pages/Discover').then((module) => ({ default: module.Discover })));
const Roadmap = lazy(() => import('./pages/Roadmap').then((module) => ({ default: module.Roadmap })));
const Learn = lazy(() => import('./pages/Learn').then((module) => ({ default: module.Learn })));
const Build = lazy(() => import('./pages/Build').then((module) => ({ default: module.Build })));
const Opportunities = lazy(() =>
  import('./pages/Opportunities').then((module) => ({ default: module.Opportunities })),
);
const Identity = lazy(() => import('./pages/Identity').then((module) => ({ default: module.Identity })));
const Resume = lazy(() => import('./pages/Resume').then((module) => ({ default: module.Resume })));
const Jobs = lazy(() => import('./pages/Jobs').then((module) => ({ default: module.Jobs })));
const Agent = lazy(() => import('./pages/Agent').then((module) => ({ default: module.Agent })));
const Login = lazy(() => import('./pages/Login').then((module) => ({ default: module.Login })));
const Onboarding = lazy(() => import('./pages/Onboarding').then((module) => ({ default: module.Onboarding })));
const Mentor = lazy(() => import('./pages/Mentor').then((module) => ({ default: module.Mentor })));
const Admin = lazy(() => import('./pages/Admin').then((module) => ({ default: module.Admin })));

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/onboarding"
        element={
          <RequireAuth>
            <Onboarding />
          </RequireAuth>
        }
      />
      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/discover" element={<Discover />} />
        <Route path="/roadmap" element={<Roadmap />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/build" element={<Build />} />
        <Route path="/opportunities" element={<Opportunities />} />
        <Route path="/identity" element={<Identity />} />
        <Route path="/resume" element={<Resume />} />
        <Route path="/jobs" element={<Jobs />} />
        <Route path="/agent" element={<Agent />} />
        <Route
          path="/mentor"
          element={
            <RequireRole roles={['mentor', 'admin']}>
              <Mentor />
            </RequireRole>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireRole roles={['admin']}>
              <Admin />
            </RequireRole>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
