import { describe, expect, it } from 'vitest';
import { createInitialState } from '../src/store/CareerStore';
import {
  computePillarScores,
  computeReadiness,
  computeSkillGaps,
  jobFit,
  nextBestAction,
  skillLevel,
} from '../src/lib/scoring';
import { getRole } from '../src/data/roles';
import { getRoadmap } from '../src/data/roadmap';
import { BRIEF_MAP } from '../src/data/projects';
import { JOB_MAP } from '../src/data/jobs';
import type { CareerState } from '../src/types';

const stateWith = (patch: Partial<CareerState>): CareerState => ({ ...createInitialState(), ...patch });

const seededFullStack = (): CareerState => {
  const role = getRole('fullstack-ai')!;
  const verifiedSkills: Record<string, number> = {};
  role.skills.forEach((skill) => {
    verifiedSkills[skill.skillId] = skill.required;
  });
  return stateWith({ targetRoleId: role.id, verifiedSkills });
};

describe('deterministic readiness engine', () => {
  it('returns 0% when no target role has been selected', () => {
    const readiness = computeReadiness(createInitialState());
    expect(readiness.overall).toBe(0);
    expect(readiness.band).toBe('Explorer');
    expect(readiness.gaps).toHaveLength(0);
    expect(readiness.nextMilestone).toBeNull();
  });

  it('is a pure function: identical evidence always produces an identical score', () => {
    const state = seededFullStack();
    const first = computeReadiness(state);
    const second = computeReadiness({ ...state });
    const third = computeReadiness({ ...state, diagnostic: { typescript: 40 } });
    expect(second).toEqual(first);
    expect(third).toEqual(first);
  });

  it('never leaves the 0–100 boundary, even with impossible evidence', () => {
    const absurd = stateWith({
      targetRoleId: 'fullstack-ai',
      verifiedSkills: { typescript: 5000, react: -80, 'llm-apps': 100 },
      diagnostic: { node: 999, apis: Number.POSITIVE_INFINITY },
    });
    const readiness = computeReadiness(absurd);
    expect(readiness.overall).toBeGreaterThanOrEqual(0);
    expect(readiness.overall).toBeLessThanOrEqual(100);
    readiness.gaps.forEach((gap) => {
      expect(gap.current).toBeGreaterThanOrEqual(0);
      expect(gap.current).toBeLessThanOrEqual(100);
      expect(gap.covered).toBeGreaterThanOrEqual(0);
      expect(gap.covered).toBeLessThanOrEqual(1);
    });
    expect(skillLevel(absurd, 'typescript')).toBe(100);
    expect(skillLevel(absurd, 'react')).toBe(0);
  });

  it('role switching produces deterministic deltas', () => {
    const diagnostic = { typescript: 70, react: 70, 'llm-apps': 70 };
    const base = stateWith({ diagnostic });
    const fullstack = computeReadiness(base, 'fullstack-ai').overall;
    const cloud = computeReadiness(base, 'cloud-devops').overall;
    const data = computeReadiness(base, 'product-data').overall;
    expect(fullstack).toBeGreaterThan(cloud);
    expect(fullstack).toBeGreaterThan(data);
    expect(new Set([fullstack, cloud, data]).size).toBeGreaterThan(1);
  });

  it('computes weighted skill gaps and takes the maximum of self-rating and verified work', () => {
    const state = stateWith({
      targetRoleId: 'fullstack-ai',
      diagnostic: { typescript: 30, react: 20 },
      verifiedSkills: { typescript: 55 },
    });
    expect(skillLevel(state, 'typescript')).toBe(55);
    const gaps = computeSkillGaps(state, 'fullstack-ai');
    const ts = gaps.find((gap) => gap.skillId === 'typescript')!;
    expect(ts.current).toBe(55);
    expect(ts.required).toBe(80);
    expect(ts.gap).toBe(25);
    expect(ts.covered).toBeCloseTo(55 / 80, 5);
    // sorted by weighted gap, the largest weighted deficit comes first
    for (let i = 1; i < gaps.length; i += 1) {
      expect(gaps[i - 1].gap * gaps[i - 1].weight).toBeGreaterThanOrEqual(gaps[i].gap * gaps[i].weight);
    }
  });

  it('reaches exactly 100% when every component is fully evidenced', () => {
    const role = getRole('fullstack-ai')!;
    const verifiedSkills: Record<string, number> = {};
    role.skills.forEach((skill) => {
      verifiedSkills[skill.skillId] = 100;
    });
    const lessons = getRoadmap(role.id).flatMap((milestone) => milestone.lessonIds);
    const perfect = stateWith({
      targetRoleId: role.id,
      verifiedSkills,
      completedLessons: Array.from(new Set(lessons)),
      completedMilestones: getRoadmap(role.id).map((milestone) => milestone.id),
      projects: ['rag-study-buddy', 'zero-downtime-api', 'retention-dashboard', 'harden-api', 'offline-flashcards'].map(
        (briefId) => ({
          id: `p-${briefId}`,
          briefId,
          repoUrl: `https://github.com/kanni/${briefId}`,
          demoUrl: `https://${briefId}.vercel.app`,
          notes: 'Shipped and documented.',
          submittedAt: new Date('2026-01-01').toISOString(),
          verified: true,
        }),
      ),
      participations: ['gsoc', 'sih', 'mlh-fellowship', 'hacktoberfest'].map((opportunityId) => ({
        opportunityId,
        joinedAt: new Date('2026-01-01').toISOString(),
      })),
      applications: ['meridian-ai-intern', 'orbit-commerce-fs', 'nimbus-devops', 'terra-ds'].map((jobId) => ({
        jobId,
        appliedAt: new Date('2026-01-01').toISOString(),
        fit: 80,
      })),
      profile: {
        ...createInitialState().profile,
        github: 'https://github.com/kanni',
        linkedin: 'https://linkedin.com/in/kanni',
      },
    });
    const readiness = computeReadiness(perfect);
    expect(readiness.components).toEqual({
      skills: 100,
      learning: 100,
      roadmap: 100,
      build: 100,
      identity: 100,
      opportunities: 100,
      applications: 100,
    });
    expect(readiness.overall).toBe(100);
    expect(readiness.band).toBe('Placement-ready');
    expect(readiness.nextMilestone).toBeNull();
  });

  it('scores job fit from verified skills and lists exact missing prerequisites', () => {
    const job = JOB_MAP['meridian-ai-intern'];
    const weak = jobFit(createInitialState(), job);
    expect(weak.fit).toBe(0);
    expect(weak.missing.length).toBe(job.skills.length);

    const strong = jobFit(
      stateWith({
        targetRoleId: 'fullstack-ai',
        verifiedSkills: { typescript: 80, react: 80, 'llm-apps': 80, 'rag-vector': 70, apis: 70 },
      }),
      job,
    );
    expect(strong.fit).toBe(100);
    expect(strong.missing).toHaveLength(0);
    expect(strong.matched).toContain('TypeScript');
  });

  it('derives the next best action from live telemetry and advances as evidence lands', () => {
    const role = getRole('fullstack-ai')!;
    const roadmap = getRoadmap(role.id);
    const noRole = nextBestAction(createInitialState());
    expect(noRole.route).toBe('/discover');

    const started = stateWith({ targetRoleId: role.id });
    const firstAction = nextBestAction(started);
    expect(firstAction.label).toBe('Start next lesson');
    expect(firstAction.route).toBe(`/learn?lesson=${roadmap[0].lessonIds[0]}`);

    const lessonsDone = stateWith({
      targetRoleId: role.id,
      completedLessons: roadmap[0].lessonIds,
      verifiedSkills: { typescript: 60 },
    });
    expect(nextBestAction(lessonsDone).label).toBe('Complete milestone');

    const afterFirstMilestone = stateWith({
      targetRoleId: role.id,
      completedLessons: roadmap[0].lessonIds,
      completedMilestones: [roadmap[0].id],
    });
    expect(nextBestAction(afterFirstMilestone).route).toBe(`/learn?lesson=${roadmap[1].lessonIds[0]}`);
    expect(BRIEF_MAP['rag-study-buddy']).toBeDefined();
  });

  it('scores all eight pillars and raises only the pillars that earned evidence', () => {
    const empty = computePillarScores(createInitialState());
    expect(empty).toHaveLength(8);
    expect(empty.every((pillar) => pillar.score >= 0 && pillar.score <= 100)).toBe(true);
    expect(empty.filter((pillar) => pillar.score === 0).length).toBeGreaterThanOrEqual(6);

    const role = getRole('fullstack-ai')!;
    const lessons = getRoadmap(role.id)[0].lessonIds;
    const progress = stateWith({
      targetRoleId: role.id,
      verifiedSkills: { typescript: 70, react: 70 },
      completedLessons: lessons,
    });
    const scored = computePillarScores(progress);
    const byId = Object.fromEntries(scored.map((pillar) => [pillar.id, pillar.score]));
    expect(byId.discover).toBeGreaterThan(0);
    expect(byId.learn).toBeGreaterThan(0);
    expect(byId.jobs).toBe(0);
  });

  it('memoises readiness per immutable snapshot without altering results', () => {
    const state = seededFullStack();
    const first = computeReadiness(state);
    const second = computeReadiness(state);
    expect(second).toBe(first);
    expect(second.overall).toBe(first.overall);

    const hypothetical = computeReadiness(state, 'data-analyst');
    expect(hypothetical).not.toBe(first);
    expect(hypothetical.overall).toBe(computeReadiness(state, 'data-analyst').overall);
  });
});
