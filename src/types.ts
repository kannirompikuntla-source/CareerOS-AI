export type SkillCategory =
  | 'Engineering'
  | 'AI'
  | 'Cloud'
  | 'Data'
  | 'Product'
  | 'Security'
  | 'Mobile';

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  blurb: string;
}

export interface RoleSkill {
  skillId: string;
  /** Relative importance of the skill inside the role (0–1). */
  weight: number;
  /** Proficiency considered "job ready" for the skill (0–100). */
  required: number;
}

export interface RoleArchetype {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  summary: string;
  demand: number;
  growth: number;
  openings: number;
  medianSalary: string;
  accent: string;
  skills: RoleSkill[];
}

export interface Milestone {
  id: string;
  roleId: string;
  sprint: number;
  stage: string;
  title: string;
  description: string;
  skillId: string;
  lessonIds: string[];
  projectId?: string;
  /** Evidence needed to mark the milestone complete. */
  evidence: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface Lesson {
  id: string;
  title: string;
  skillId: string;
  minutes: number;
  level: 'Foundation' | 'Intermediate' | 'Advanced';
  summary: string;
  points: string[];
  quiz: QuizQuestion;
}

export interface ProjectBrief {
  id: string;
  title: string;
  roleTags: string[];
  skills: string[];
  difficulty: 'Starter' | 'Core' | 'Advanced';
  hours: number;
  brief: string;
  requirements: string[];
  stretch: string[];
  impact: number;
}

export interface Opportunity {
  id: string;
  title: string;
  org: string;
  type: 'Hackathon' | 'Open Source' | 'Fellowship' | 'Competition';
  mode: 'Online' | 'Hybrid' | 'On-site';
  deadline: string;
  prize: string;
  requiredSkills: string[];
  minProficiency: number;
  tags: string[];
  url: string;
  blurb: string;
}

export interface JobSkill {
  skillId: string;
  weight: number;
  required: number;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  roleId: string;
  location: string;
  type: 'Internship' | 'Full-time' | 'New-grad';
  stipend: string;
  posted: string;
  skills: JobSkill[];
  blurb: string;
  accent: string;
}

export interface ProjectSubmission {
  id: string;
  briefId: string;
  repoUrl: string;
  demoUrl: string;
  notes: string;
  submittedAt: string;
  verified: boolean;
}

export interface SecurityEvent {
  id: string;
  kind: 'xss' | 'prompt-injection' | 'tamper' | 'url' | 'input';
  severity: 'low' | 'medium' | 'high' | 'critical';
  detail: string;
  source: string;
  timestamp: string;
  blocked: boolean;
}

export interface AgentAction {
  label: string;
  route: string;
}

export interface AgentMessage {
  id: string;
  role: 'agent' | 'user';
  content: string;
  actions?: AgentAction[];
  timestamp: string;
  blocked?: boolean;
  source?: 'deterministic' | 'gemini' | 'guardrail';
}

export interface StudentProfile {
  name: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  github: string;
  linkedin: string;
  bio: string;
}

export interface Toast {
  id: string;
  title: string;
  message: string;
  tone: 'success' | 'info' | 'security' | 'warn';
  module: string;
}

export interface Application {
  jobId: string;
  appliedAt: string;
  fit: number;
}

export interface Participation {
  opportunityId: string;
  joinedAt: string;
}

export interface IntegrityState {
  checksum: string;
  verifiedAt: string;
  tampered: boolean;
}

export interface CareerState {
  schema: number;
  profile: StudentProfile;
  targetRoleId: string | null;
  diagnostic: Record<string, number>;
  verifiedSkills: Record<string, number>;
  completedLessons: string[];
  completedMilestones: string[];
  projects: ProjectSubmission[];
  applications: Application[];
  participations: Participation[];
  privacyMode: boolean;
  agentMessages: AgentMessage[];
  securityLog: SecurityEvent[];
  integrity: IntegrityState;
  createdAt: string;
}

export interface PersistedEnvelope {
  data: CareerState;
  checksum: string;
  savedAt: string;
}
