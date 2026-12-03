import type { Lesson } from '../types';

export const LESSONS: Lesson[] = [
  {
    id: 'ts-contracts',
    title: 'Type-safe contracts in TypeScript',
    skillId: 'typescript',
    minutes: 8,
    level: 'Foundation',
    summary:
      'Model impossible states out of existence with discriminated unions and readonly data — the same discipline that keeps CareerOS state honest.',
    points: [
      'Prefer discriminated unions over boolean flags: `{ status: "ok" } | { status: "error", reason: string }` cannot be misread.',
      'Make external input `unknown` until it passes a parser; never cast raw JSON to a domain type.',
      'Use `satisfies` to keep literal inference while enforcing a shape.',
    ],
    quiz: {
      question: 'Which construct best prevents an impossible state like “loading with data and no error”?',
      options: ['Optional booleans', 'Discriminated union of states', 'Any + type assertion', 'Multiple refs'],
      answer: 1,
      explanation:
        'A discriminated union gives each state exactly the fields it needs, so the invalid combination cannot be represented.',
    },
  },
  {
    id: 'react-state',
    title: 'Composable React state with context',
    skillId: 'react',
    minutes: 10,
    level: 'Foundation',
    summary:
      'One store, many consumers: how a single reactive context keeps eight modules in sync without prop drilling.',
    points: [
      'Lift shared state to the closest common ancestor and expose narrow, intention-revealing actions.',
      'Derive values (scores, fits) instead of storing them — derived data can never drift.',
      'Batch multi-part updates into one action so subscribers see a consistent snapshot.',
    ],
    quiz: {
      question: 'Why should readiness scores be derived rather than stored?',
      options: [
        'They render faster',
        'Stored scores can drift from the underlying evidence',
        'React forbids storing numbers',
        'Derived values are cached automatically',
      ],
      answer: 1,
      explanation:
        'Derivation guarantees the score always matches the evidence in the store — no reconciliation bugs.',
    },
  },
  {
    id: 'api-design',
    title: 'Designing idempotent REST APIs',
    skillId: 'apis',
    minutes: 9,
    level: 'Intermediate',
    summary:
      'Retries happen. Make POST endpoints safe to repeat with idempotency keys, explicit status codes and paginated reads.',
    points: [
      'Accept an `Idempotency-Key` header and return the original result for repeats.',
      'Use 201 + Location on create, 409 on conflict, 422 for semantic validation.',
      'Cursor pagination beats offset pagination on large, mutating datasets.',
    ],
    quiz: {
      question: 'A client retries a payment POST after a timeout. What prevents a double charge?',
      options: ['A longer timeout', 'An idempotency key stored server-side', 'PUT instead of POST', 'HTTP caching'],
      answer: 1,
      explanation: 'The server records the key and replays the original response instead of executing again.',
    },
  },
  {
    id: 'sql-indexes',
    title: 'Indexing for analytical queries',
    skillId: 'databases',
    minutes: 9,
    level: 'Intermediate',
    summary:
      'Read the plan before adding an index: composite column order, covering indexes and the cost of writes.',
    points: [
      'Lead a composite index with the column you filter by most selectively.',
      'A covering index can satisfy a query without touching the table.',
      'Every index taxes writes — measure before and after.',
    ],
    quiz: {
      question: 'For `WHERE tenant_id = ? ORDER BY created_at DESC`, the best index starts with…',
      options: ['created_at', '(tenant_id, created_at)', 'a hash on all columns', 'No index'],
      answer: 1,
      explanation: 'Equality column first, then the sort column, lets the engine seek and scan in order.',
    },
  },
  {
    id: 'llm-structured',
    title: 'Structuring LLM calls with schemas',
    skillId: 'llm-apps',
    minutes: 10,
    level: 'Intermediate',
    summary:
      'Unstructured chat does not ship. Constrain output, validate it, and degrade gracefully when the model fails.',
    points: [
      'Ask for JSON matching a schema and validate with the same parser as any untrusted input.',
      'Keep system instructions and user content in separate, clearly delimited channels.',
      'Always have a deterministic fallback path for latency, cost and failure.',
    ],
    quiz: {
      question: 'What should happen when a model returns invalid JSON?',
      options: ['Retry forever', 'Validate, then fall back or repair deterministically', 'Store it anyway', 'Show raw output'],
      answer: 1,
      explanation: 'Treat model output as untrusted: validate, then repair or fall back so the user flow never breaks.',
    },
  },
  {
    id: 'rag-chunking',
    title: 'Chunking strategies for retrieval',
    skillId: 'rag-vector',
    minutes: 11,
    level: 'Advanced',
    summary:
      'Retrieval quality is decided before the embedding model runs. Chunk on meaning, keep metadata, and evaluate recall.',
    points: [
      'Chunk on semantic boundaries (headings, functions) with a small overlap.',
      'Store metadata (source, date, section) so you can filter before you search.',
      'Measure retrieval recall@k separately from answer quality.',
    ],
    quiz: {
      question: 'Which change most directly improves retrieval recall?',
      options: ['Bigger context window', 'Semantic chunks with useful metadata filters', 'More temperature', 'Longer system prompt'],
      answer: 1,
      explanation: 'Better chunk boundaries and filters put the right passage in front of the ranker.',
    },
  },
  {
    id: 'ai-eval',
    title: 'Evaluating AI outputs with rubrics',
    skillId: 'model-eval',
    minutes: 9,
    level: 'Intermediate',
    summary:
      'If you cannot measure quality, you cannot ship an AI feature. Build small golden sets and rubric graders.',
    points: [
      'Start with 30–50 representative cases and a written rubric.',
      'Track pass rate, latency and cost per release — regressions are silent otherwise.',
      'Include adversarial cases: injections, empty input, conflicting instructions.',
    ],
    quiz: {
      question: 'A prompt change raises user ratings but drops golden-set pass rate. What do you do?',
      options: ['Ship it', 'Investigate the regressions before shipping', 'Delete the tests', 'Raise temperature'],
      answer: 1,
      explanation: 'Ratings are noisy; golden-set regressions usually signal concrete failures worth fixing first.',
    },
  },
  {
    id: 'k8s-deploy',
    title: 'Deploying a container to Kubernetes',
    skillId: 'containers',
    minutes: 12,
    level: 'Advanced',
    summary:
      'A Deployment, a Service, probes that mean something, and a rollout strategy you can undo.',
    points: [
      'Set resource requests/limits so the scheduler and autoscaler behave.',
      'Liveness restarts, readiness removes from rotation — do not swap them.',
      'Use rolling updates with `maxUnavailable: 0` and keep the previous revision for rollback.',
    ],
    quiz: {
      question: 'Which probe should fail when a dependency is down but the process is healthy?',
      options: ['Liveness', 'Readiness', 'Startup', 'None'],
      answer: 1,
      explanation: 'Readiness removes the pod from traffic without restarting a healthy process.',
    },
  },
  {
    id: 'iac-terraform',
    title: 'Infrastructure as code with Terraform',
    skillId: 'cloud-infra',
    minutes: 11,
    level: 'Intermediate',
    summary:
      'Reproducible environments, remote state, and plans that get reviewed like code.',
    points: [
      'Modules for reusable units, environments for values — never copy-paste stacks.',
      'Lock remote state and review `plan` output in every pull request.',
      'Tag resources for cost allocation before the bill arrives.',
    ],
    quiz: {
      question: 'Why keep Terraform state remote and locked?',
      options: ['Faster syntax', 'Shared truth and safe concurrent applies', 'It compresses better', 'It hides secrets'],
      answer: 1,
      explanation: 'Remote state is the source of truth; locking prevents two applies from corrupting it.',
    },
  },
  {
    id: 'cicd-trunk',
    title: 'Trunk-based CI pipelines',
    skillId: 'cicd',
    minutes: 8,
    level: 'Intermediate',
    summary:
      'Small merges, fast feedback, immutable artifacts and reversible deploys.',
    points: [
      'Keep the pipeline under ten minutes; run slow suites in parallel or nightly.',
      'Build once, promote the same artifact through environments.',
      'Every deploy needs a tested rollback path.',
    ],
    quiz: {
      question: 'What is the safest way to promote a build from staging to production?',
      options: ['Rebuild from main', 'Deploy the exact artifact that passed staging', 'Copy files manually', 'Skip staging'],
      answer: 1,
      explanation: 'Promoting the tested artifact removes an entire class of “works in staging” surprises.',
    },
  },
  {
    id: 'ab-test',
    title: 'Designing a trustworthy A/B test',
    skillId: 'experimentation',
    minutes: 12,
    level: 'Advanced',
    summary:
      'Power before launch, guardrails during, and a decision rule agreed before you peek.',
    points: [
      'Compute the sample size from the minimum detectable effect before starting.',
      'Pre-register the primary metric and guardrail metrics.',
      'Do not stop early on a promising p-value — peeking inflates false positives.',
    ],
    quiz: {
      question: 'Peeking at results daily and stopping when p < 0.05 causes…',
      options: ['Higher power', 'Inflated false-positive rate', 'Better randomisation', 'Smaller samples needed'],
      answer: 1,
      explanation: 'Repeated looks without correction multiply the chances of a spurious significant result.',
    },
  },
  {
    id: 'threat-model',
    title: 'Threat modeling a web API',
    skillId: 'security-fundamentals',
    minutes: 10,
    level: 'Foundation',
    summary:
      'Assets, entry points, trust boundaries and STRIDE — ten minutes of thinking that prevents months of incidents.',
    points: [
      'Draw the data flow and mark every trust boundary.',
      'For each boundary ask: spoofing, tampering, repudiation, disclosure, DoS, elevation.',
      'Turn each credible threat into a testable control or an accepted risk.',
    ],
    quiz: {
      question: 'A client sends `?role=admin` and the server trusts it. Which STRIDE category is this?',
      options: ['Spoofing', 'Tampering', 'Elevation of privilege', 'Repudiation'],
      answer: 2,
      explanation: 'Trusting a client-supplied role lets a user elevate their own privileges.',
    },
  },
  {
    id: 'stats-ci',
    title: 'Confidence intervals that hold up',
    skillId: 'statistics',
    minutes: 10,
    level: 'Intermediate',
    summary:
      'What “95% confident” really means, when to bootstrap, and why tiny samples lie.',
    points: [
      'A 95% interval covers the true value in 95% of repeated samples — not 95% probability for this one.',
      'Bootstrap resampling works well for skewed metrics like revenue.',
      'Report effect sizes with intervals, not just significance.',
    ],
    quiz: {
      question: 'A CI for lift is [-1%, +6%]. What is the defensible conclusion?',
      options: ['The feature clearly works', 'The feature clearly hurts', 'Inconclusive — the effect could be negative or positive', 'Run no more tests'],
      answer: 2,
      explanation: 'The interval spans zero, so the data cannot distinguish a small loss from a real gain.',
    },
  },
  {
    id: 'mobile-offline',
    title: 'Offline-first mobile data sync',
    skillId: 'mobile',
    minutes: 11,
    level: 'Advanced',
    summary:
      'Optimistic writes, a durable outbox and conflict resolution that users can understand.',
    points: [
      'Write locally first, then queue mutations in a durable outbox.',
      'Give every record a client-generated ID so retries are idempotent.',
      'Resolve conflicts with last-write-wins plus a user-visible history for critical fields.',
    ],
    quiz: {
      question: 'What makes an offline retry safe?',
      options: ['A spinner', 'Client-generated IDs and idempotent mutations', 'Longer timeouts', 'Clearing the cache'],
      answer: 1,
      explanation: 'Idempotent, client-identified mutations can be replayed without duplicating data.',
    },
  },
  {
    id: 'sre-signals',
    title: 'Golden signals & SLOs',
    skillId: 'observability',
    minutes: 9,
    level: 'Intermediate',
    summary:
      'Latency, traffic, errors, saturation — and turning them into an error budget your team can act on.',
    points: [
      'Measure latency at p95/p99, not the average.',
      'Define an SLO from user expectations, then derive the error budget.',
      'Alert on burn rate, not on every blip.',
    ],
    quiz: {
      question: 'Which alert is most actionable?',
      options: ['CPU > 80% for a second', 'Error budget burning 10× faster than allowed', 'A pod restarted once', 'Disk at 40%'],
      answer: 1,
      explanation: 'Burn-rate alerts reflect user-visible risk and are worth waking someone for.',
    },
  },
];

export const LESSON_MAP: Record<string, Lesson> = Object.fromEntries(
  LESSONS.map((l) => [l.id, l]),
);
