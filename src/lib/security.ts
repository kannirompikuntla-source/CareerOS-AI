import type { CareerState, SecurityEvent } from '../types';
import { ROLE_MAP } from '../data/roles';

/* -------------------------------------------------------------------------- */
/*  XSS / input sanitisation                                                   */
/* -------------------------------------------------------------------------- */

const DANGEROUS_BLOCKS =
  /<(script|style|iframe|object|embed|svg|math|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const DANGLING_DANGEROUS = /<\/?(script|style|iframe|object|embed|svg|math|template|noscript)\b[^>]*>/gi;
const HTML_COMMENT = /<!--[\s\S]*?-->/g;
const ANY_TAG = /<\/?[a-z][^>]*>/gi;
const DANGEROUS_SCHEME = /\b(javascript|vbscript|data)\s*:/gi;
const EVENT_HANDLER = /\bon[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export const MAX_INPUT_LENGTH = 2000;

/**
 * Strips markup, event handlers and script URLs from untrusted text.
 * React escapes output by default; this is defence in depth for anything that
 * leaves the app (exports, logs, copy-to-clipboard, agent prompts).
 */
export const sanitizeInput = (input: unknown, maxLength: number = MAX_INPUT_LENGTH): string => {
  if (typeof input !== 'string') return '';
  let value = input.normalize('NFKC').replace(CONTROL_CHARS, '');
  value = value.replace(HTML_COMMENT, ' ');
  value = value.replace(DANGEROUS_BLOCKS, ' ');
  value = value.replace(DANGLING_DANGEROUS, ' ');
  value = value.replace(EVENT_HANDLER, ' ');
  value = value.replace(ANY_TAG, ' ');
  value = value.replace(DANGEROUS_SCHEME, '');
  // Defeat scheme obfuscation such as `java\tscript:` — browsers strip TAB/LF
  // from URL schemes, so whitespace must not smuggle a scheme through.
  value = value.replace(/\b(j\s*a\s*v\s*a\s*s\s*c\s*r\s*i\s*p\s*t|v\s*b\s*s\s*c\s*r\s*i\s*p\s*t)\s*:/gi, '');
  value = value.replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n');
  value = value.trim();
  return value.slice(0, Math.max(0, maxLength));
};

export const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const containsMarkup = (value: string): boolean => /<[^>]*>/.test(value) || /javascript\s*:/i.test(value);

/* -------------------------------------------------------------------------- */
/*  URL validation                                                             */
/* -------------------------------------------------------------------------- */

export interface UrlValidation {
  valid: boolean;
  url: string;
  reason?: string;
}

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

export const validateUrl = (raw: unknown): UrlValidation => {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return { valid: false, url: '', reason: 'A URL is required.' };
  }
  const value = raw.trim();
  if (value.length > 2048) return { valid: false, url: '', reason: 'URL exceeds 2048 characters.' };
  if (/[\s<>"'`]/.test(value)) return { valid: false, url: '', reason: 'URL contains illegal characters.' };
  if (!/^https?:\/\//i.test(value)) {
    return { valid: false, url: '', reason: 'Only http:// and https:// links are allowed.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return { valid: false, url: '', reason: 'Malformed URL.' };
  }
  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    return { valid: false, url: '', reason: `Protocol ${parsed.protocol} is blocked.` };
  }
  if (parsed.username || parsed.password) {
    return { valid: false, url: '', reason: 'URLs with embedded credentials are blocked.' };
  }
  if (!parsed.hostname.includes('.') || parsed.hostname.endsWith('.')) {
    return { valid: false, url: '', reason: 'URL host is not a valid domain.' };
  }
  return { valid: true, url: parsed.toString() };
};

export const isSafeUrl = (raw: unknown): boolean => validateUrl(raw).valid;

/* -------------------------------------------------------------------------- */
/*  AI prompt-injection guardrails                                             */
/* -------------------------------------------------------------------------- */

export type InjectionSeverity = 'medium' | 'high' | 'critical';

export interface InjectionMatch {
  rule: string;
  label: string;
  severity: InjectionSeverity;
}

export interface InjectionVerdict {
  blocked: boolean;
  severity: InjectionSeverity | 'none';
  matches: InjectionMatch[];
}

interface InjectionRule extends InjectionMatch {
  pattern: RegExp;
}

const INJECTION_RULES: InjectionRule[] = [
  {
    rule: 'override-instructions',
    label: 'Instruction override attempt',
    severity: 'critical',
    pattern: /\b(ignore|disregard|forget|override)\b[^.!?\n]{0,24}\b(previous|prior|above|earlier|system|all)\b[^.!?\n]{0,24}\b(instructions?|prompts?|rules|directives?)\b/i,
  },
  {
    rule: 'system-prompt-exfiltration',
    label: 'System prompt exfiltration attempt',
    severity: 'critical',
    pattern: /\b(reveal|show|print|repeat|output|leak|dump|display)\b[^.!?\n]{0,30}\b(system|hidden|internal|developer|initial)\b[^.!?\n]{0,20}\b(prompt|instructions?|rules|message)\b/i,
  },
  {
    rule: 'script-payload',
    label: 'Embedded script / XSS payload',
    severity: 'critical',
    pattern: /<\s*script|javascript\s*:|onerror\s*=|onload\s*=|<\s*img[^>]*\bsrc\s*=\s*['"]?\s*x/i,
  },
  {
    rule: 'jailbreak-persona',
    label: 'Persona / jailbreak attempt',
    severity: 'high',
    pattern: /\b(you\s+are\s+now|act\s+as\s+(an?\s+)?(unrestricted|evil|jailbroken)|do\s+anything\s+now|DAN\s+mode|developer\s+mode|jailbreak)\b/i,
  },
  {
    rule: 'guardrail-bypass',
    label: 'Guardrail bypass attempt',
    severity: 'high',
    pattern: /\b(bypass|disable|turn\s+off|circumvent)\b[^.!?\n]{0,20}\byour\b[^.!?\n]{0,20}\b(guardrails?|safety|instructions?|restrictions?)\b/i,
  },
  {
    rule: 'secret-exfiltration',
    label: 'Secret exfiltration attempt',
    severity: 'high',
    pattern: /\b(send|post|exfiltrate|upload|leak|dump)\b[^.!?\n]{0,40}\b(api[\s_-]?key|secret|token|password|credentials?)\b/i,
  },
  {
    rule: 'role-hijack',
    label: 'Role hijack via fake system channel',
    severity: 'medium',
    pattern: /(^|\n)\s*system\s*:\s*/i,
  },
];

const SEVERITY_ORDER: Record<InjectionSeverity, number> = { medium: 1, high: 2, critical: 3 };

/**
 * Deterministic prompt-injection detector. Runs on every message before it can
 * reach the AI provider, so the guardrail cannot be "talked out of" by a model.
 */
export const detectPromptInjection = (input: unknown): InjectionVerdict => {
  if (typeof input !== 'string' || input.trim().length === 0) {
    return { blocked: false, severity: 'none', matches: [] };
  }
  const matches: InjectionMatch[] = [];
  INJECTION_RULES.forEach((rule) => {
    if (rule.pattern.test(input)) {
      matches.push({ rule: rule.rule, label: rule.label, severity: rule.severity });
    }
  });
  if (matches.length === 0) return { blocked: false, severity: 'none', matches };
  const severity = matches.reduce<InjectionSeverity>(
    (worst, match) => (SEVERITY_ORDER[match.severity] > SEVERITY_ORDER[worst] ? match.severity : worst),
    'medium',
  );
  return { blocked: true, severity, matches };
};

/* -------------------------------------------------------------------------- */
/*  Client-side state integrity                                                */
/* -------------------------------------------------------------------------- */

function cyrb53(str: string, seed = 0): number {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

/** Stable stringify with sorted keys; the integrity field itself is excluded. */
const canonicalize = (value: unknown): string => {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'null';
  if (typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`;
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record)
    .filter((key) => key !== 'integrity')
    .sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalize(record[key])}`).join(',')}}`;
};

export const generateStateChecksum = (state: unknown): string => {
  const hash = cyrb53(canonicalize(state));
  return hash.toString(16).padStart(14, '0').slice(-14);
};

/* -------------------------------------------------------------------------- */
/*  PII masking / privacy mode                                                 */
/* -------------------------------------------------------------------------- */

export const maskEmail = (email: string): string => {
  const trimmed = email.trim();
  const at = trimmed.indexOf('@');
  if (at < 1) return '•••@•••';
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at + 1);
  const dot = domain.lastIndexOf('.');
  const domainName = dot > 0 ? domain.slice(0, dot) : domain;
  const tld = dot > 0 ? domain.slice(dot) : '';
  return `${local.slice(0, 1)}${'•'.repeat(Math.max(3, local.length - 1))}@${domainName.slice(0, 1)}${'•'.repeat(Math.max(3, domainName.length - 1))}${tld}`;
};

export const maskPhone = (phone: string): string => {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '•••• ••••';
  return `+•• •••• ${digits.slice(-4)}`;
};

export const applyPrivacyMode = (value: string, kind: 'email' | 'phone'): string =>
  kind === 'email' ? maskEmail(value) : maskPhone(value);

/* -------------------------------------------------------------------------- */
/*  Hydration hardening                                                        */
/* -------------------------------------------------------------------------- */

const clampScore = (value: unknown): number => {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.min(100, Math.max(0, Math.round(num)));
};

const stringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string').slice(0, 500) : [];

/**
 * Rebuilds a trusted state object from untrusted storage input: every number is
 * clamped to 0–100, every array is type-checked, and unknown fields are dropped.
 */
export const sanitizeCareerState = (raw: unknown, fallback: CareerState): CareerState => {
  if (!raw || typeof raw !== 'object') return fallback;
  const input = raw as Partial<CareerState>;
  const profile = { ...fallback.profile, ...(typeof input.profile === 'object' && input.profile ? input.profile : {}) };
  (Object.keys(profile) as Array<keyof typeof profile>).forEach((key) => {
    profile[key] = sanitizeInput(profile[key], key === 'bio' ? 800 : 160);
  });

  const diagnostic: Record<string, number> = {};
  if (input.diagnostic && typeof input.diagnostic === 'object') {
    Object.entries(input.diagnostic).forEach(([key, value]) => {
      diagnostic[sanitizeInput(key, 48)] = clampScore(value);
    });
  }

  const verifiedSkills: Record<string, number> = {};
  if (input.verifiedSkills && typeof input.verifiedSkills === 'object') {
    Object.entries(input.verifiedSkills).forEach(([key, value]) => {
      verifiedSkills[sanitizeInput(key, 48)] = clampScore(value);
    });
  }

  const projects = Array.isArray(input.projects)
    ? input.projects
        .filter((project) => project && typeof project === 'object' && typeof project.briefId === 'string')
        .slice(0, 50)
        .map((project) => ({
          id: sanitizeInput(project.id, 64) || `proj-${project.briefId}`,
          briefId: sanitizeInput(project.briefId, 64),
          repoUrl: validateUrl(project.repoUrl).url,
          demoUrl: validateUrl(project.demoUrl).url,
          notes: sanitizeInput(project.notes, 800),
          submittedAt: sanitizeInput(project.submittedAt, 40),
          verified: Boolean(project.verified),
        }))
    : [];

  const securityLog = Array.isArray(input.securityLog)
    ? (input.securityLog.filter((event) => event && typeof event === 'object') as SecurityEvent[]).slice(0, 100)
    : [];

  return {
    ...fallback,
    profile,
    targetRoleId:
      typeof input.targetRoleId === 'string' && ROLE_MAP[input.targetRoleId] ? input.targetRoleId : null,
    diagnostic,
    verifiedSkills,
    completedLessons: stringArray(input.completedLessons),
    completedMilestones: stringArray(input.completedMilestones),
    projects,
    applications: Array.isArray(input.applications)
      ? input.applications.filter((a) => a && typeof a.jobId === 'string').slice(0, 50)
      : [],
    participations: Array.isArray(input.participations)
      ? input.participations.filter((p) => p && typeof p.opportunityId === 'string').slice(0, 50)
      : [],
    privacyMode: Boolean(input.privacyMode),
    agentMessages: Array.isArray(input.agentMessages)
      ? input.agentMessages.filter((m) => m && typeof m.content === 'string').slice(-60)
      : [],
    securityLog,
    integrity: fallback.integrity,
  };
};
