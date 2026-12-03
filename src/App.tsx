import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { Dashboard } from './pages/Dashboard';
import { Discover } from './pages/Discover';
import { Roadmap } from './pages/Roadmap';
import { Learn } from './pages/Learn';
import { Build } from './pages/Build';
import { Opportunities } from './pages/Opportunities';
import { Identity } from './pages/Identity';
import { Resume } from './pages/Resume';
import { Jobs } from './pages/Jobs';
import { Agent } from './pages/Agent';

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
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
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
