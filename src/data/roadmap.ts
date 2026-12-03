import type { Milestone } from '../types';

const m = (
  roleId: string,
  sprint: number,
  stage: string,
  title: string,
  description: string,
  skillId: string,
  lessonIds: string[],
  evidence: string,
  projectId?: string,
): Milestone => ({
  id: `${roleId}-m${sprint}`,
  roleId,
  sprint,
  stage,
  title,
  description,
  skillId,
  lessonIds,
  evidence,
  projectId,
});

export const ROADMAPS: Record<string, Milestone[]> = {
  'fullstack-ai': [
    m('fullstack-ai', 1, 'Foundation', 'Type-safe foundations', 'Make TypeScript a thinking tool: model states, parse boundaries, refactor without fear.', 'typescript', ['ts-contracts'], 'Lesson checkpoint passed with ≥ 1 correct answer'),
    m('fullstack-ai', 2, 'Core craft', 'Composable product surfaces', 'Build a small multi-page app on one reactive store — no prop drilling, no duplicated state.', 'react', ['react-state'], 'A deployed React app with shared state'),
    m('fullstack-ai', 3, 'AI edge', 'LLM calls you can trust', 'Wire a schema-validated LLM call with a deterministic fallback and an evaluation harness.', 'llm-apps', ['llm-structured', 'ai-eval'], 'Repo with schema validation + 20 golden cases', 'rag-study-buddy'),
    m('fullstack-ai', 4, 'Ship', 'Retrieval that cites sources', 'Add hybrid retrieval with chunk metadata so every answer can point at its evidence.', 'rag-vector', ['rag-chunking'], 'Shipped project with citation UI', 'rag-study-buddy'),
    m('fullstack-ai', 5, 'Signal', 'Harden the API layer', 'Threat model the API, validate inputs, and encode outputs. Security is a feature, not a phase.', 'apis', ['api-design', 'threat-model'], 'Threat model table + merged hardening PR', 'harden-api'),
    m('fullstack-ai', 6, 'Apply', 'Public proof & applications', 'Publish the portfolio, write two case studies, and apply to five matched roles.', 'communication', [], 'Public profile + 5 applications', 'oss-contribution'),
  ],
  'cloud-devops': [
    m('cloud-devops', 1, 'Foundation', 'Linux, DNS and the packet path', 'Understand what actually happens between a browser and your container.', 'linux', ['sre-signals'], 'A written request-path diagram'),
    m('cloud-devops', 2, 'Core craft', 'Containers that behave', 'Ship a small, non-root image with probes that distinguish liveness from readiness.', 'containers', ['k8s-deploy'], 'Image < 150 MB deployed to a cluster'),
    m('cloud-devops', 3, 'Platform', 'Infrastructure as code', 'Make a cluster reproducible from an empty account with remote state and reviewed plans.', 'cloud-infra', ['iac-terraform'], 'Terraform plan in CI', 'zero-downtime-api'),
    m('cloud-devops', 4, 'Ship', 'Delivery you can undo', 'Build once, promote the same artifact, and rehearse the rollback drill.', 'cicd', ['cicd-trunk'], 'Pipeline + rollback runbook', 'zero-downtime-api'),
    m('cloud-devops', 5, 'Signal', 'Reliability as a product', 'Define SLOs from user expectations and alert on burn rate instead of CPU.', 'observability', ['sre-signals'], 'Dashboard with SLO + error budget'),
    m('cloud-devops', 6, 'Apply', 'Secure by default', 'Threat model the platform, add supply-chain scanning, then apply with proof of work.', 'security-fundamentals', ['threat-model'], 'Threat model + 5 applications', 'oss-contribution'),
  ],
  'product-data': [
    m('product-data', 1, 'Foundation', 'Uncertainty you can explain', 'Confidence intervals, power, and the limits of p-values — in plain language.', 'statistics', ['stats-ci'], 'Lesson checkpoint passed'),
    m('product-data', 2, 'Core craft', 'SQL that scales to the question', 'Window functions, cohort logic and query plans that do not melt the warehouse.', 'sql-analytics', ['sql-indexes'], 'A cohort query reviewed by a peer'),
    m('product-data', 3, 'AI edge', 'Experiments worth trusting', 'Pre-register metrics, compute sample size, and resist the urge to peek.', 'experimentation', ['ab-test'], 'Experiment design doc', 'retention-dashboard'),
    m('product-data', 4, 'Ship', 'Charts that answer questions', 'One dashboard, one decision. Every chart has a takeaway in its title.', 'viz', [], 'Published dashboard', 'retention-dashboard'),
    m('product-data', 5, 'Signal', 'Product sense on paper', 'Write a one-page memo: insight, decision, risk, next test.', 'product-sense', [], 'Memo shared with a mentor'),
    m('product-data', 6, 'Apply', 'Narratives that travel', 'Turn analysis into a five-slide story an executive can repeat.', 'communication', [], 'Portfolio case study + 5 applications', 'oss-contribution'),
  ],
  'security-engineer': [
    m('security-engineer', 1, 'Foundation', 'Think like an attacker', 'Assets, trust boundaries, STRIDE — then turn threats into testable controls.', 'security-fundamentals', ['threat-model'], 'STRIDE table for a real API'),
    m('security-engineer', 2, 'Core craft', 'Secure coding reflexes', 'Validate at boundaries, encode at output, deny by default.', 'secure-coding', ['api-design'], 'Input validation module + tests'),
    m('security-engineer', 3, 'AI edge', 'Harden the API surface', 'Rate limits, authz checks and audit logs that survive review.', 'apis', ['api-design'], '3 merged fixes with regression tests', 'harden-api'),
    m('security-engineer', 4, 'Ship', 'Infrastructure attack surface', 'Containers, IAM and network policies — secure defaults for the platform.', 'cloud-infra', ['k8s-deploy', 'iac-terraform'], 'Hardened deployment repo', 'zero-downtime-api'),
    m('security-engineer', 5, 'Signal', 'Detection & response', 'Make the audit log useful: signals, SLOs and an incident runbook.', 'observability', ['sre-signals'], 'Alerting rules + runbook'),
    m('security-engineer', 6, 'Apply', 'Public security writing', 'Publish one responsible-disclosure write-up or threat-model case study, then apply.', 'communication', [], 'Published write-up + 5 applications', 'oss-contribution'),
  ],
  'mobile-ai': [
    m('mobile-ai', 1, 'Foundation', 'Type-safe app foundations', 'Model app state as a union of screens and sessions; parse everything at the edge.', 'typescript', ['ts-contracts'], 'Lesson checkpoint passed'),
    m('mobile-ai', 2, 'Core craft', 'Composable native-feeling UI', 'Shared state, predictable navigation, and lists that stay at 60 fps.', 'react', ['react-state'], 'A published cross-platform build'),
    m('mobile-ai', 3, 'AI edge', 'Offline-first sync', 'Local-first writes, a durable outbox and idempotent retries.', 'mobile', ['mobile-offline'], 'Offline demo video + repo', 'offline-flashcards'),
    m('mobile-ai', 4, 'Ship', 'AI on the device', 'Schema-validated generation with a local fallback when the network dies.', 'llm-apps', ['llm-structured'], 'Shipped app with AI fallback', 'offline-flashcards'),
    m('mobile-ai', 5, 'Signal', 'Measure before you ship', 'Golden-set evaluation and crash/latency budgets for the AI features.', 'model-eval', ['ai-eval'], 'Eval report in the repo'),
    m('mobile-ai', 6, 'Apply', 'Storytelling for product teams', 'Write the launch note: problem, approach, metrics, trade-offs. Then apply.', 'communication', [], 'Case study + 5 applications', 'oss-contribution'),
  ],
};

export const getRoadmap = (roleId: string | null): Milestone[] =>
  roleId ? ROADMAPS[roleId] ?? [] : [];

export const getMilestone = (roleId: string, id: string): Milestone | undefined =>
  getRoadmap(roleId).find((milestone) => milestone.id === id);
