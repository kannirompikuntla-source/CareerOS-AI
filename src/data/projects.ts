import type { ProjectBrief } from '../types';

export const PROJECT_BRIEFS: ProjectBrief[] = [
  {
    id: 'rag-study-buddy',
    title: 'RAG Study Buddy with citations',
    roleTags: ['fullstack-ai', 'mobile-ai'],
    skills: ['llm-apps', 'rag-vector', 'typescript', 'model-eval'],
    difficulty: 'Core',
    hours: 14,
    impact: 22,
    brief:
      'Upload course notes, ask questions, and get answers that cite the exact paragraph they came from. No citation, no claim.',
    requirements: [
      'Ingest PDFs/markdown and chunk on headings with metadata',
      'Hybrid retrieval (keyword + vector) with a reranking step',
      'Answer strictly from retrieved context; show source chips',
      'A 30-case golden set with pass/fail results in the README',
    ],
    stretch: ['Streaming answers', 'Cost/latency dashboard per query'],
  },
  {
    id: 'zero-downtime-api',
    title: 'Zero-downtime API on Kubernetes',
    roleTags: ['cloud-devops', 'security-engineer'],
    skills: ['containers', 'cicd', 'observability', 'cloud-infra'],
    difficulty: 'Advanced',
    hours: 16,
    impact: 24,
    brief:
      'Take a small REST service from laptop to a reproducible cluster: infrastructure as code, pipeline, probes and a rollback you have actually rehearsed.',
    requirements: [
      'Dockerfile under 150 MB with a non-root user',
      'Terraform (or equivalent) for cluster + registry, state stored remotely',
      'CI pipeline: lint, test, build once, promote the same image',
      'Readiness/liveness probes and a documented rollback drill',
    ],
    stretch: ['HPA on custom metrics', 'SLO dashboard with error budget'],
  },
  {
    id: 'retention-dashboard',
    title: 'Cohort retention & funnel dashboard',
    roleTags: ['product-data'],
    skills: ['sql-analytics', 'viz', 'experimentation', 'python'],
    difficulty: 'Core',
    hours: 12,
    impact: 20,
    brief:
      'Using a public e-commerce dataset, build the analysis a product team would actually open on Monday morning — and defend one decision from it.',
    requirements: [
      'Weekly cohort retention matrix with window functions',
      'Funnel with drop-off by device and acquisition channel',
      'One experiment readout with confidence intervals',
      'A one-page memo: insight, decision, risk',
    ],
    stretch: ['Forecast next quarter retention', 'Segment-level significance testing'],
  },
  {
    id: 'harden-api',
    title: 'Threat model & harden an API',
    roleTags: ['security-engineer', 'fullstack-ai'],
    skills: ['security-fundamentals', 'secure-coding', 'apis', 'observability'],
    difficulty: 'Core',
    hours: 10,
    impact: 20,
    brief:
      'Pick an open-source API, draw its trust boundaries, then ship fixes for the three highest-risk threats with regression tests.',
    requirements: [
      'STRIDE table with assets, boundaries and mitigations',
      'At least 3 fixes with tests proving the exploit no longer works',
      'Input validation and output encoding at every boundary',
      'Security headers and an audit log for auth events',
    ],
    stretch: ['Dependency scanning in CI', 'Rate limiting with token buckets'],
  },
  {
    id: 'offline-flashcards',
    title: 'Offline-first AI flashcards app',
    roleTags: ['mobile-ai'],
    skills: ['mobile', 'llm-apps', 'react', 'apis'],
    difficulty: 'Advanced',
    hours: 15,
    impact: 22,
    brief:
      'A cross-platform app that generates cards from notes, works on a train with no signal, and syncs when you resurface.',
    requirements: [
      'Local database with a durable outbox for mutations',
      'Client-generated IDs so retries never duplicate cards',
      'AI card generation with schema validation and a local fallback',
      'Spaced-repetition scheduling visible in the UI',
    ],
    stretch: ['On-device model option', 'Conflict history for edits'],
  },
  {
    id: 'oss-contribution',
    title: 'Ship a real open-source contribution',
    roleTags: ['fullstack-ai', 'cloud-devops', 'product-data', 'security-engineer', 'mobile-ai'],
    skills: ['communication', 'typescript', 'product-sense'],
    difficulty: 'Starter',
    hours: 8,
    impact: 16,
    brief:
      'Find an issue labelled “good first issue”, fix it properly, and get it merged. One merged PR beats ten tutorial clones.',
    requirements: [
      'A merged pull request linked in the submission',
      'Tests for the change and a clear commit message',
      'A short write-up of what you learned about the codebase',
    ],
    stretch: ['Review someone else’s PR', 'Become a repeat contributor'],
  },
];

export const BRIEF_MAP: Record<string, ProjectBrief> = Object.fromEntries(
  PROJECT_BRIEFS.map((p) => [p.id, p]),
);
