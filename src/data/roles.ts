import type { RoleArchetype, Skill } from '../types';

export const SKILLS: Skill[] = [
  { id: 'typescript', name: 'TypeScript', category: 'Engineering', blurb: 'Types that make refactors safe and contracts explicit.' },
  { id: 'react', name: 'React & UI Engineering', category: 'Engineering', blurb: 'Component composition, state, and accessible interfaces.' },
  { id: 'node', name: 'Node.js Services', category: 'Engineering', blurb: 'Event-driven services, streaming, and process boundaries.' },
  { id: 'apis', name: 'API Design', category: 'Engineering', blurb: 'Versioned, idempotent, observable contracts between systems.' },
  { id: 'databases', name: 'Data Modeling & SQL', category: 'Data', blurb: 'Schemas, indexes, transactions and query plans.' },
  { id: 'python', name: 'Python', category: 'Engineering', blurb: 'Scripting, data tooling and service glue.' },
  { id: 'llm-apps', name: 'LLM Application Engineering', category: 'AI', blurb: 'Structured prompting, tool use, and safe orchestration.' },
  { id: 'rag-vector', name: 'RAG & Vector Search', category: 'AI', blurb: 'Retrieval quality, chunking, embeddings and ranking.' },
  { id: 'model-eval', name: 'AI Evaluation & Guardrails', category: 'AI', blurb: 'Rubrics, regression suites and injection defenses for AI.' },
  { id: 'ml-fundamentals', name: 'ML Fundamentals', category: 'AI', blurb: 'Losses, features, bias/variance and model selection.' },
  { id: 'cloud-infra', name: 'Cloud Infrastructure', category: 'Cloud', blurb: 'Networks, IAM, compute and cost-aware architecture.' },
  { id: 'containers', name: 'Containers & Kubernetes', category: 'Cloud', blurb: 'Images, scheduling, probes and progressive rollout.' },
  { id: 'cicd', name: 'CI/CD & GitOps', category: 'Cloud', blurb: 'Pipelines, environments and reversible delivery.' },
  { id: 'observability', name: 'Observability & SRE', category: 'Cloud', blurb: 'Golden signals, SLOs and blameless incident review.' },
  { id: 'linux', name: 'Linux & Networking', category: 'Cloud', blurb: 'Processes, filesystems, DNS, TLS and packet basics.' },
  { id: 'security-fundamentals', name: 'Security Fundamentals', category: 'Security', blurb: 'Threat modeling, authz, secrets and OWASP Top 10.' },
  { id: 'secure-coding', name: 'Secure Coding', category: 'Security', blurb: 'Input validation, output encoding, and safe defaults.' },
  { id: 'statistics', name: 'Statistics & Inference', category: 'Data', blurb: 'Uncertainty, power, and what a p-value does not say.' },
  { id: 'sql-analytics', name: 'Analytical SQL', category: 'Data', blurb: 'Window functions, cohorts and funnel modelling.' },
  { id: 'experimentation', name: 'Experimentation & A/B', category: 'Data', blurb: 'Randomisation, guardrail metrics and trustworthy reads.' },
  { id: 'viz', name: 'Data Visualization', category: 'Data', blurb: 'Charts that answer a question instead of decorating one.' },
  { id: 'product-sense', name: 'Product Sense', category: 'Product', blurb: 'Problem framing, trade-offs and user empathy.' },
  { id: 'communication', name: 'Communication & Storytelling', category: 'Product', blurb: 'Executive-ready narratives backed by evidence.' },
  { id: 'mobile', name: 'Mobile Engineering', category: 'Mobile', blurb: 'Native-feeling flows, offline sync and app lifecycle.' },
];

export const SKILL_MAP: Record<string, Skill> = Object.fromEntries(
  SKILLS.map((s) => [s.id, s]),
);

export const skillName = (id: string): string => SKILL_MAP[id]?.name ?? id;

export const ROLES: RoleArchetype[] = [
  {
    id: 'fullstack-ai',
    name: 'Full-Stack AI Engineer',
    shortName: 'Full-Stack AI',
    tagline: 'Ship AI features end-to-end — from prompt to production UI.',
    summary:
      'Builds products where LLMs are a component, not a demo: typed APIs, retrieval, evaluation and a polished front end.',
    demand: 94,
    growth: 38,
    openings: 4820,
    medianSalary: '₹18–28 LPA',
    accent: '#3DDC97',
    skills: [
      { skillId: 'typescript', weight: 1, required: 80 },
      { skillId: 'react', weight: 1, required: 80 },
      { skillId: 'llm-apps', weight: 1, required: 75 },
      { skillId: 'rag-vector', weight: 0.8, required: 65 },
      { skillId: 'node', weight: 0.8, required: 70 },
      { skillId: 'apis', weight: 0.7, required: 70 },
      { skillId: 'databases', weight: 0.7, required: 65 },
      { skillId: 'model-eval', weight: 0.6, required: 60 },
    ],
  },
  {
    id: 'cloud-devops',
    name: 'Cloud & DevOps Architect',
    shortName: 'Cloud & DevOps',
    tagline: 'Design the platforms every other engineer ships on.',
    summary:
      'Owns infrastructure as code, delivery pipelines and reliability: the person paged when the system bends.',
    demand: 89,
    growth: 27,
    openings: 3640,
    medianSalary: '₹16–26 LPA',
    accent: '#6EA8FF',
    skills: [
      { skillId: 'cloud-infra', weight: 1, required: 80 },
      { skillId: 'containers', weight: 0.9, required: 75 },
      { skillId: 'cicd', weight: 0.8, required: 75 },
      { skillId: 'linux', weight: 0.7, required: 70 },
      { skillId: 'observability', weight: 0.7, required: 70 },
      { skillId: 'security-fundamentals', weight: 0.6, required: 60 },
      { skillId: 'python', weight: 0.5, required: 60 },
      { skillId: 'typescript', weight: 0.4, required: 55 },
    ],
  },
  {
    id: 'product-data',
    name: 'Product Data Scientist',
    shortName: 'Product Data',
    tagline: 'Turn messy product behaviour into decisions leadership trusts.',
    summary:
      'Designs experiments, models funnels and pairs with product teams to decide what to build next — and what to kill.',
    demand: 86,
    growth: 31,
    openings: 2980,
    medianSalary: '₹16–24 LPA',
    accent: '#C99BFF',
    skills: [
      { skillId: 'statistics', weight: 1, required: 80 },
      { skillId: 'sql-analytics', weight: 0.9, required: 75 },
      { skillId: 'experimentation', weight: 0.8, required: 70 },
      { skillId: 'python', weight: 0.8, required: 70 },
      { skillId: 'viz', weight: 0.7, required: 65 },
      { skillId: 'product-sense', weight: 0.7, required: 65 },
      { skillId: 'ml-fundamentals', weight: 0.6, required: 60 },
      { skillId: 'communication', weight: 0.6, required: 60 },
    ],
  },
  {
    id: 'security-engineer',
    name: 'Application Security Engineer',
    shortName: 'AppSec',
    tagline: 'Find the flaw before someone else does.',
    summary:
      'Threat models features, hardens APIs and builds guardrails that developers actually adopt.',
    demand: 82,
    growth: 24,
    openings: 1740,
    medianSalary: '₹17–27 LPA',
    accent: '#FFC46B',
    skills: [
      { skillId: 'security-fundamentals', weight: 1, required: 80 },
      { skillId: 'secure-coding', weight: 1, required: 80 },
      { skillId: 'apis', weight: 0.7, required: 70 },
      { skillId: 'linux', weight: 0.6, required: 65 },
      { skillId: 'cloud-infra', weight: 0.6, required: 65 },
      { skillId: 'observability', weight: 0.5, required: 60 },
      { skillId: 'node', weight: 0.5, required: 60 },
      { skillId: 'python', weight: 0.4, required: 55 },
    ],
  },
  {
    id: 'mobile-ai',
    name: 'Mobile AI Product Engineer',
    shortName: 'Mobile AI',
    tagline: 'Put intelligence in people’s pockets — offline, fast, private.',
    summary:
      'Ships cross-platform apps with on-device and cloud AI, offline-first sync and battery-aware design.',
    demand: 78,
    growth: 29,
    openings: 2110,
    medianSalary: '₹15–23 LPA',
    accent: '#FF8FA3',
    skills: [
      { skillId: 'mobile', weight: 1, required: 80 },
      { skillId: 'typescript', weight: 0.8, required: 75 },
      { skillId: 'llm-apps', weight: 0.8, required: 70 },
      { skillId: 'react', weight: 0.7, required: 70 },
      { skillId: 'apis', weight: 0.6, required: 65 },
      { skillId: 'product-sense', weight: 0.6, required: 60 },
      { skillId: 'model-eval', weight: 0.4, required: 55 },
      { skillId: 'communication', weight: 0.3, required: 50 },
    ],
  },
];

export const ROLE_MAP: Record<string, RoleArchetype> = Object.fromEntries(
  ROLES.map((r) => [r.id, r]),
);

export const getRole = (id: string | null): RoleArchetype | null =>
  id ? ROLE_MAP[id] ?? null : null;
