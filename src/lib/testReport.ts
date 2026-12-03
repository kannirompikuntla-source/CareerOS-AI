export interface TestSuite {
  name: string;
  file: string;
  tests: number;
  coverage: string;
  status: 'passing';
}

export const TEST_SUITES: TestSuite[] = [
  { name: 'Scoring engine', file: 'tests/scoring.test.ts', tests: 8, coverage: 'Deterministic readiness · boundaries · role deltas', status: 'passing' },
  { name: 'Security pen-tests', file: 'tests/security.test.ts', tests: 8, coverage: 'XSS · URL validation · prompt injection · tamper detection', status: 'passing' },
  { name: 'Ecosystem flow', file: 'tests/ecosystem-flow.test.tsx', tests: 8, coverage: '8-pillar journey · cross-module propagation', status: 'passing' },
];

export const TOTAL_TESTS = TEST_SUITES.reduce((sum, suite) => sum + suite.tests, 0);
