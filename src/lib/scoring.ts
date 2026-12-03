import { getRole, skillName } from '../data/roles';
import { getRoadmap } from '../data/roadmap';
import { BRIEF_MAP } from '../data/projects';
import { JOB_MAP } from '../data/jobs';
import type { CareerState, Job, Milestone, Opportunity, RoleArchetype } from '../types';

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const round = (value: number): number => Math.round(clamp(value, 0, 100));

export interface SkillGap {
  skillId: string;
  name: string;
  current: number;
  required: number;
  gap: number;
  weight: number;
  covered: number;
}

export interface ReadinessComponents {
  skills: number;
  learning: number;
  roadmap: number;
  build: number;
  identity: number;
  opportunities: number;
  applications: number;
}

export type ReadinessBand = 'Explorer' | 'Builder' | 'Specialist' | 'Candidate' | 'Placement-ready';

export interface Readiness {
  overall: number;
  components: ReadinessComponents;
  gaps: SkillGap[];
  band: ReadinessBand;
  nextMilestone: Milestone | null;
  weightedCoverage: number;
}

export const PILLAR_WEIGHTS: ReadinessComponents = {
  skills: 0.38,
  learning: 0.1,
  roadmap: 0.14,
  build: 0.16,
  identity: 0.08,
  opportunities: 0.07,
  applications: 0.07,
};

/** Highest proficiency demonstrated for a skill (self-reported diagnostic or verified work). */
export const skillLevel = (state: CareerState, skillId: string): number => {
  const diagnostic = state.diagnostic[skillId] ?? 0;
  const verified = state.verifiedSkills[skillId] ?? 0;
  return round(Math.max(diagnostic, verified));
};

export const roleLessons = (role: RoleArchetype): string[] => {
  const ids = new Set<string>();
  getRoadmap(role.id).forEach((milestone) => milestone.lessonIds.forEach((id) => ids.add(id)));
  return Array.from(ids);
};

export const computeSkillGaps = (state: CareerState, roleId: string | null): SkillGap[] => {
  const role = getRole(roleId);
  if (!role) return [];
  return role.skills
    .map((entry) => {
      const current = skillLevel(state, entry.skillId);
      return {
        skillId: entry.skillId,
        name: skillName(entry.skillId),
        current,
        required: entry.required,
        gap: Math.max(0, entry.required - current),
        weight: entry.weight,
        covered: clamp(current / entry.required, 0, 1),
      };
    })
    .sort((a, b) => b.gap * b.weight - a.gap * a.weight);
};

const skillComponent = (gaps: SkillGap[]): number => {
  if (gaps.length === 0) return 0;
  const totalWeight = gaps.reduce((sum, gap) => sum + gap.weight, 0);
  if (totalWeight === 0) return 0;
  const covered = gaps.reduce((sum, gap) => sum + gap.covered * gap.weight, 0);
  return round((covered / totalWeight) * 100);
};

const learningComponent = (state: CareerState, role: RoleArchetype): number => {
  const lessons = roleLessons(role);
  if (lessons.length === 0) return 0;
  const done = lessons.filter((id) => state.completedLessons.includes(id)).length;
  return round((done / lessons.length) * 100);
};

const roadmapComponent = (state: CareerState, role: RoleArchetype): number => {
  const milestones = getRoadmap(role.id);
  if (milestones.length === 0) return 0;
  const done = milestones.filter((milestone) => state.completedMilestones.includes(milestone.id)).length;
  return round((done / milestones.length) * 100);
};

const buildComponent = (state: CareerState): number => {
  const relevant = state.projects.filter((project) => {
    const brief = BRIEF_MAP[project.briefId];
    return Boolean(brief);
  });
  const impact = relevant.reduce((sum, project) => {
    const brief = BRIEF_MAP[project.briefId];
    const hasRepo = project.repoUrl.length > 0;
    const hasDemo = project.demoUrl.length > 0;
    return sum + brief.impact * (hasRepo ? 1 : 0.5) * (hasDemo ? 1 : 0.85);
  }, 0);
  return round(impact);
};

const identityComponent = (state: CareerState): number => {
  const p = state.profile;
  const fields: Array<[string, number]> = [
    [p.name, 12],
    [p.headline, 10],
    [p.email, 10],
    [p.phone, 8],
    [p.location, 6],
    [p.github, 14],
    [p.linkedin, 10],
    [p.bio.length > 40 ? p.bio : '', 14],
    [state.completedLessons.length > 0 ? 'lessons' : '', 8],
    [state.projects.length > 0 ? 'projects' : '', 8],
  ];
  const score = fields.reduce((sum, [value, weight]) => sum + (value ? weight : 0), 0);
  return round(score);
};

const opportunitiesComponent = (state: CareerState): number =>
  round((Math.min(state.participations.length, 4) / 4) * 100);

const applicationsComponent = (state: CareerState): number =>
  round((Math.min(state.applications.length, 4) / 4) * 100);

export const bandFor = (overall: number): ReadinessBand => {
  if (overall >= 85) return 'Placement-ready';
  if (overall >= 70) return 'Candidate';
  if (overall >= 45) return 'Specialist';
  if (overall >= 20) return 'Builder';
  return 'Explorer';
};

/**
 * State objects are treated as immutable snapshots, so results can be cached
 * per snapshot (and per hypothetical role) without ever going stale.
 */
const readinessCache = new WeakMap<CareerState, Map<string, Readiness>>();

/** Pure, deterministic readiness computation — the single source of truth for every score in CareerOS. */
export const computeReadiness = (state: CareerState, roleId: string | null = state.targetRoleId): Readiness => {
  const cacheKey = roleId ?? '__none__';
  const cached = readinessCache.get(state)?.get(cacheKey);
  if (cached) return cached;

  const result = calculateReadiness(state, roleId);
  const bucket = readinessCache.get(state) ?? new Map<string, Readiness>();
  bucket.set(cacheKey, result);
  readinessCache.set(state, bucket);
  return result;
};

const calculateReadiness = (state: CareerState, roleId: string | null): Readiness => {
  const role = getRole(roleId);
  const gaps = computeSkillGaps(state, roleId);

  if (!role) {
    return {
      overall: 0,
      components: { skills: 0, learning: 0, roadmap: 0, build: 0, identity: 0, opportunities: 0, applications: 0 },
      gaps: [],
      band: 'Explorer',
      nextMilestone: null,
      weightedCoverage: 0,
    };
  }

  const components: ReadinessComponents = {
    skills: skillComponent(gaps),
    learning: learningComponent(state, role),
    roadmap: roadmapComponent(state, role),
    build: buildComponent(state),
    identity: identityComponent(state),
    opportunities: opportunitiesComponent(state),
    applications: applicationsComponent(state),
  };

  const overall = round(
    (Object.keys(PILLAR_WEIGHTS) as Array<keyof ReadinessComponents>).reduce(
      (sum, key) => sum + components[key] * PILLAR_WEIGHTS[key],
      0,
    ),
  );

  const nextMilestone =
    getRoadmap(role.id).find((milestone) => !state.completedMilestones.includes(milestone.id)) ?? null;

  return {
    overall,
    components,
    gaps,
    band: bandFor(overall),
    nextMilestone,
    weightedCoverage: components.skills,
  };
};

/** Scores for the 8 nav pillars, used by the sidebar and the dashboard. */
export interface PillarScore {
  id: string;
  label: string;
  score: number;
}

export const computePillarScores = (state: CareerState): PillarScore[] => {
  const readiness = computeReadiness(state);
  const role = getRole(state.targetRoleId);
  const agentTurns = state.agentMessages.filter((message) => message.role === 'user').length;
  return [
    { id: 'discover', label: 'Discover', score: state.targetRoleId ? readiness.components.skills : 0 },
    { id: 'roadmap', label: 'Roadmap', score: readiness.components.roadmap },
    { id: 'learn', label: 'Learn', score: readiness.components.learning },
    { id: 'build', label: 'Build', score: readiness.components.build },
    { id: 'opportunities', label: 'Opportunities', score: readiness.components.opportunities },
    { id: 'identity', label: 'Identity', score: readiness.components.identity },
    { id: 'jobs', label: 'Jobs', score: readiness.components.applications },
    { id: 'agent', label: 'Agent', score: round(Math.min(agentTurns, 5) * 20) },
  ].map((pillar) => ({
    ...pillar,
    score: role ? pillar.score : pillar.id === 'discover' ? 0 : pillar.score,
  }));
};

export interface JobFit {
  fit: number;
  matched: string[];
  missing: Array<{ skillId: string; name: string; current: number; required: number }>;
}

/** Fit percentage for a job posting against verified evidence. */
export const jobFit = (state: CareerState, job: Job): JobFit => {
  const totalWeight = job.skills.reduce((sum, skill) => sum + skill.weight, 0);
  if (totalWeight === 0) return { fit: 0, matched: [], missing: [] };
  let score = 0;
  const matched: string[] = [];
  const missing: JobFit['missing'] = [];
  job.skills.forEach((skill) => {
    const current = skillLevel(state, skill.skillId);
    const covered = clamp(current / skill.required, 0, 1);
    score += covered * skill.weight;
    if (current >= skill.required * 0.75) matched.push(skillName(skill.skillId));
    if (current < skill.required) {
      missing.push({ skillId: skill.skillId, name: skillName(skill.skillId), current, required: skill.required });
    }
  });
  return {
    fit: round((score / totalWeight) * 100),
    matched,
    missing: missing.sort((a, b) => b.required - a.required),
  };
};

export const rankedJobs = (state: CareerState): Array<{ job: Job; fit: JobFit }> =>
  Object.values(JOB_MAP)
    .map((job) => ({ job, fit: jobFit(state, job) }))
    .sort((a, b) => b.fit.fit - a.fit.fit);

export interface OpportunityMatch {
  score: number;
  metSkills: string[];
  gapSkills: string[];
}

export const opportunityMatch = (state: CareerState, opportunity: Opportunity): OpportunityMatch => {
  if (opportunity.requiredSkills.length === 0) return { score: 0, metSkills: [], gapSkills: [] };
  let sum = 0;
  const metSkills: string[] = [];
  const gapSkills: string[] = [];
  opportunity.requiredSkills.forEach((skillId) => {
    const level = skillLevel(state, skillId);
    sum += clamp(level / Math.max(opportunity.minProficiency, 1), 0, 1);
    if (level >= opportunity.minProficiency) metSkills.push(skillName(skillId));
    else gapSkills.push(skillName(skillId));
  });
  const base = (sum / opportunity.requiredSkills.length) * 100;
  const readinessBonus = computeReadiness(state).overall * 0.1;
  return { score: round(base * 0.9 + readinessBonus), metSkills, gapSkills };
};

export interface NextAction {
  label: string;
  route: string;
  reason: string;
}

/** The single highest-leverage next action, used by the dashboard and the AI agent. */
export const nextBestAction = (state: CareerState): NextAction => {
  const role = getRole(state.targetRoleId);
  if (!role) {
    return { label: 'Pick your target role', route: '/discover', reason: 'Every score in CareerOS is calculated against a target role.' };
  }
  const readiness = computeReadiness(state);
  const milestone = readiness.nextMilestone;
  if (milestone) {
    const pendingLesson = milestone.lessonIds.find((id) => !state.completedLessons.includes(id));
    if (pendingLesson) {
      return {
        label: 'Start next lesson',
        route: `/learn?lesson=${pendingLesson}`,
        reason: `“${milestone.title}” is your next sprint and needs this lesson.`,
      };
    }
    if (milestone.projectId && !state.projects.some((p) => p.briefId === milestone.projectId)) {
      return {
        label: 'Ship project',
        route: '/build',
        reason: `Milestone “${milestone.title}” needs proof-of-work to count.`,
      };
    }
    return {
      label: 'Complete milestone',
      route: '/roadmap',
      reason: `All lessons for “${milestone.title}” are verified — lock in the milestone.`,
    };
  }
  const topJob = rankedJobs(state)[0];
  if (topJob && topJob.fit.fit >= 55) {
    return {
      label: 'View matched role',
      route: '/jobs',
      reason: `${topJob.job.title} at ${topJob.job.company} is a ${topJob.fit.fit}% fit.`,
    };
  }
  return {
    label: `Strengthen ${readiness.gaps[0]?.name ?? 'your profile'}`,
    route: '/learn',
    reason: `This is the largest weighted gap for ${role.shortName}.`,
  };
};

export const readinessDelta = (before: CareerState, after: CareerState): number =>
  computeReadiness(after).overall - computeReadiness(before).overall;
