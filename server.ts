import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import { getFallbackOpportunities } from './src/data/fallbackOpportunities.ts';
import type { OpportunityBase, OpportunityType, RankedOpportunity } from './src/types/career.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface IncomingProject {
  title: string;
  description: string;
}

interface IncomingProfile {
  name: string;
  degreeBranch: string;
  graduationMonth: string;
  graduationYear: number;
  targetRole: string;
  targetCompanyType: 'startup' | 'product' | 'service' | 'any';
  currentSkills: string[];
  projects: IncomingProject[];
  hoursPerWeek: number;
}

const SKILL_GAP_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    readiness_score: {
      type: Type.INTEGER,
      description: 'Overall placement readiness score from 0 to 100.',
    },
    readiness_reason: {
      type: Type.STRING,
      description:
        'A concise one-sentence explanation for the score referencing the student skills and projects.',
    },
    strengths: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        '3 to 5 concise bullet-style strength statements grounded in the student actual skills and projects.',
    },
    gaps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          skill: {
            type: Type.STRING,
            description: 'Specific missing or underdeveloped skill required for the target role.',
          },
          importance: {
            type: Type.STRING,
            enum: ['high', 'medium', 'low'],
            description: 'Priority level for landing the target role.',
          },
          why_it_matters_for_this_role: {
            type: Type.STRING,
            description:
              'Specific explanation tying this gap to the target role, company type, and student existing projects.',
          },
          resources: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: {
                  type: Type.STRING,
                  description: 'Specific, real-world resource title.',
                },
                type: {
                  type: Type.STRING,
                  enum: ['course', 'docs', 'practice', 'video'],
                  description: 'Resource format.',
                },
              },
              required: ['title', 'type'],
            },
            description: '2 to 3 concrete learning resources for this gap.',
          },
        },
        required: ['skill', 'importance', 'why_it_matters_for_this_role', 'resources'],
      },
      description: '4 to 6 prioritized skill gaps.',
    },
    plan: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          day: {
            type: Type.INTEGER,
            description: 'Day number sequentially from 1 to 14.',
          },
          task: {
            type: Type.STRING,
            description:
              'Concrete, actionable daily task tailored to the student hours/week, projects, and skill gaps.',
          },
          duration_minutes: {
            type: Type.INTEGER,
            description: 'Estimated study duration in minutes realistic for the student weekly budget.',
          },
          related_gap: {
            type: Type.STRING,
            description: 'Name of the skill gap from the gaps list that this day addresses.',
          },
        },
        required: ['day', 'task', 'duration_minutes', 'related_gap'],
      },
      description: 'A complete 14-day sequential learning plan (days 1 through 14).',
    },
  },
  required: ['readiness_score', 'readiness_reason', 'strengths', 'gaps', 'plan'],
};

function buildPrompt(profile: IncomingProfile): string {
  const companyMap: Record<IncomingProfile['targetCompanyType'], string> = {
    product: 'Product-based tech company (e.g., Flipkart, Razorpay, Atlassian, Amazon, Swiggy)',
    startup: 'Fast-paced early/growth-stage startup',
    service: 'IT Services / Consulting enterprise (e.g., TCS Digital, Infosys SP, Accenture)',
    any: 'Product, startup, or high-bar tech hiring tracks in India',
  };

  const projectLines = profile.projects
    .map((p, idx) => `${idx + 1}. "${p.title}": ${p.description}`)
    .join('\n');

  const dailyBudgetMinutes = Math.max(30, Math.round((profile.hoursPerWeek * 60) / 7));

  return `Evaluate the career readiness of this final-year engineering student in India:

Student Name: ${profile.name}
Degree & Branch: ${profile.degreeBranch}
Expected Graduation: ${profile.graduationMonth} ${profile.graduationYear}
Target Role: ${profile.targetRole}
Target Company Type: ${companyMap[profile.targetCompanyType]}
Weekly Preparation Budget: ${profile.hoursPerWeek} hours/week (~${dailyBudgetMinutes} minutes/day)
Current Skills: ${profile.currentSkills.join(', ')}
Projects:
${projectLines}

Strict Requirements:
1. Evaluate ONLY the student's explicitly listed skills (${profile.currentSkills.join(', ')}) and projects (${profile.projects.map((p) => p.title).join(', ')}). Do NOT assume or credit unmentioned skills. Reference their actual named skills and project titles directly in readiness_reason, strengths, gap explanations, and plan tasks.
2. readiness_score must be an integer 0-100 strictly calibrated against Indian campus/off-campus hiring standards for "${profile.targetRole}" at a ${profile.targetCompanyType} company:
   - 0-35: Foundation Stage — sparse or missing core languages/CS fundamentals/frameworks required for "${profile.targetRole}" (for example, only 1-2 basic skills listed).
   - 36-59: Developing Stage — has partial stack or projects, but missing multiple critical skills for "${profile.targetRole}" (such as DSA, databases, backend/frontend depth, or testing).
   - 60-79: Competitive Stage — solid technical stack and real projects aligned with "${profile.targetRole}", needing system design, scalability, or interview polish.
   - 80-100: Interview Ready — strong coverage across core languages, DSA, architecture, testing, and production-grade projects.
3. readiness_reason must be exactly one concise sentence explaining why the score matches the current skill set (${profile.currentSkills.length} listed skills) and projects.
4. Provide 3-5 short, concrete strengths grounded strictly in the listed skills and projects.
5. Provide 4-6 skill gaps ordered by importance (high, medium, low). Each gap must include 2-3 specific, recognizable resources (courses, official docs, practice platforms/problem sets, or technical video series) with accurate type values.
6. Provide exactly 14 items in "plan" numbered day 1 through day 14, with realistic duration_minutes matching ~${dailyBudgetMinutes} min/day (allow lighter/heavier days between 30 and 150 minutes) and referencing how to upgrade or leverage their existing projects where applicable.`;
}

function getFriendlyGeminiError(err: unknown): { status: number; message: string } {
  const errObj = err as { status?: number; message?: string } | null;
  const numericStatus = typeof errObj?.status === 'number' ? errObj.status : undefined;
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (
    numericStatus === 400 ||
    numericStatus === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key') ||
    lower.includes('permission_denied') ||
    lower.includes('403')
  ) {
    return {
      status: 502,
      message:
        'Gemini API authentication failed. Please verify GEMINI_API_KEY in Settings > Secrets and retry.',
    };
  }
  if (numericStatus === 404 || lower.includes('not_found')) {
    return {
      status: 502,
      message: 'The configured Gemini model could not be reached. Please try again shortly.',
    };
  }
  if (
    numericStatus === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('429') ||
    lower.includes('quota')
  ) {
    return {
      status: 429,
      message:
        'The AI diagnostic service is temporarily busy due to rate limits. Please wait a moment and try again.',
    };
  }
  if (
    numericStatus === 503 ||
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('high demand')
  ) {
    return {
      status: 503,
      message:
        'The AI diagnostic service is temporarily experiencing high demand. Please tap Retry in a moment.',
    };
  }
  if (lower.includes('timeout') || lower.includes('network') || lower.includes('fetch')) {
    return {
      status: 504,
      message: 'Connection to the AI diagnostic service timed out. Please retry in a few seconds.',
    };
  }

  return {
    status: 502,
    message: 'Unable to generate your skill gap report right now. Please try again.',
  };
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout after ${ms}ms (${label})`));
    }, ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

async function generateSkillGapWithRetry(ai: GoogleGenAI, profile: IncomingProfile) {
  const attempts: string[] = [
    'gemini-4-hydrogen',
    'gemini-3.1-flash-lite',
    'gemini-3.1-flash-lite',
  ];
  let lastError: unknown;

  for (let idx = 0; idx < attempts.length; idx++) {
    const modelName = attempts[idx];
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: modelName,
          contents: buildPrompt(profile),
          config: {
            systemInstruction:
              'You are a senior technical hiring mentor and staff engineer advising final-year engineering students in India. Return strictly valid JSON matching the provided schema. Ground every observation in the student actual projects and skills.',
            responseMimeType: 'application/json',
            responseSchema: SKILL_GAP_RESPONSE_SCHEMA,
          },
        }),
        25000,
        modelName
      );

      const text = extractJsonText(response.text ?? '');
      if (!text) {
        throw new Error('Empty response received from model.');
      }

      const parsed = JSON.parse(text);
      if (
        typeof parsed.readiness_score !== 'number' ||
        typeof parsed.readiness_reason !== 'string' ||
        !Array.isArray(parsed.strengths) ||
        !Array.isArray(parsed.gaps) ||
        !Array.isArray(parsed.plan)
      ) {
        throw new Error('Malformed JSON structure returned from model.');
      }

      // Clamp score and normalize 14-day plan ordering
      parsed.readiness_score = Math.max(0, Math.min(100, Math.round(parsed.readiness_score)));
      parsed.plan = parsed.plan
        .slice(0, 14)
        .map((item: { day?: number; task?: string; duration_minutes?: number; related_gap?: string }, i: number) => ({
          day: typeof item.day === 'number' && item.day >= 1 && item.day <= 14 ? Math.round(item.day) : i + 1,
          task: String(item.task ?? ''),
          duration_minutes: Math.max(15, Math.round(Number(item.duration_minutes) || 45)),
          related_gap: String(item.related_gap ?? 'Core Readiness'),
        }))
        .sort((a: { day: number }, b: { day: number }) => a.day - b.day);

      return parsed;
    } catch (err) {
      lastError = err;
      const status = (err as { status?: number } | null)?.status;
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const isTransient =
        status === 429 ||
        status === 500 ||
        status === 503 ||
        msg.includes('429') ||
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('unavailable') ||
        msg.includes('high demand') ||
        msg.includes('timeout') ||
        err instanceof SyntaxError;
      if (idx < attempts.length - 1 && isTransient) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        continue;
      }
      throw lastError;
    }
  }

  throw lastError;
}

const OPPORTUNITIES_RANKING_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    rankings: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: 'Exact id of the candidate opportunity from the input list.',
          },
          match_score: {
            type: Type.INTEGER,
            description: 'Fit score from 0 to 100 based on student skills, projects, and target role.',
          },
          reason: {
            type: Type.STRING,
            description:
              '1 to 2 concise sentences explaining why this fits or stretches the student, explicitly citing their own listed skills or projects.',
          },
          missing_skills: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Specific required or helpful skills missing from the student profile.',
          },
        },
        required: ['id', 'match_score', 'reason', 'missing_skills'],
      },
    },
  },
  required: ['rankings'],
};

function extractJsonArrayOrObject(raw: string): unknown {
  const cleaned = extractJsonText(raw);
  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBracket = cleaned.indexOf('[');
    const lastBracket = cleaned.lastIndexOf(']');
    if (firstBracket !== -1 && lastBracket > firstBracket) {
      return JSON.parse(cleaned.slice(firstBracket, lastBracket + 1));
    }
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    throw new SyntaxError('Unable to parse JSON from grounded search output');
  }
}

function normalizeOpportunityType(raw: unknown): OpportunityType {
  const value = String(raw ?? '').toLowerCase().trim();
  if (value.includes('intern')) return 'internship';
  if (value.includes('hack') || value.includes('challenge') || value.includes('contest')) {
    return 'hackathon';
  }
  return 'job';
}

function normalizeDeadline(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) return null;
  return trimmed;
}

function normalizeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^https?:\/\/[^\s]+$/i.test(trimmed)) return null;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}

const GROUNDED_EXTRACTION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    opportunities: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          organization: { type: Type.STRING },
          type: { type: Type.STRING, enum: ['internship', 'job', 'hackathon'] },
          link: { type: Type.STRING },
          deadline: { type: Type.STRING, nullable: true },
          eligibility: { type: Type.STRING },
          skills: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['title', 'organization', 'type', 'link', 'eligibility', 'skills'],
      },
    },
  },
  required: ['opportunities'],
};

function parseCandidateRows(
  rawArray: unknown[],
  fallbackRole: string,
  groundingLinks: Array<{ title: string; uri: string }>
): OpportunityBase[] {
  const items: OpportunityBase[] = [];
  const seenKeys = new Set<string>();

  for (let i = 0; i < rawArray.length; i++) {
    const row = rawArray[i] as Record<string, unknown> | null;
    if (!row || typeof row !== 'object') continue;

    const title = String(row.title ?? '').trim();
    const organization = String(row.organization ?? '').trim();
    if (!title || !organization) continue;

    let link = normalizeHttpUrl(row.link);
    if (!link && groundingLinks.length > 0) {
      const orgToken = organization.toLowerCase().split(/\s+/)[0];
      const matchingChunk = groundingLinks.find(
        (g) =>
          g.title.toLowerCase().includes(orgToken) || g.uri.toLowerCase().includes(orgToken)
      );
      link = matchingChunk?.uri ?? groundingLinks[i % groundingLinks.length]?.uri ?? null;
    }
    if (!link) continue;

    const dedupKey = `${title.toLowerCase()}::${organization.toLowerCase()}`;
    if (seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);

    const skills = Array.isArray(row.skills)
      ? row.skills.map((s) => String(s).trim()).filter(Boolean).slice(0, 6)
      : [];

    items.push({
      id: `gs-${i + 1}-${organization.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20)}`,
      title,
      organization,
      type: normalizeOpportunityType(row.type),
      link,
      deadline: normalizeDeadline(row.deadline),
      eligibility: String(row.eligibility ?? 'Final-year engineering students in India').trim(),
      skills: skills.length > 0 ? skills : [fallbackRole],
    });
  }

  return items;
}

let searchGroundingCooldownUntil = 0;

function isQuotaOrToolError(err: unknown): boolean {
  const status = (err as { status?: number } | null)?.status;
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    status === 429 ||
    status === 403 ||
    status === 400 ||
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota') ||
    msg.includes('permission_denied')
  );
}

async function fetchGroundedOpportunitiesWithFallback(
  ai: GoogleGenAI,
  profile: IncomingProfile
): Promise<{
  items: OpportunityBase[];
  source: 'google-search' | 'fallback';
  groundingLinks: Array<{ title: string; uri: string }>;
}> {
  if (Date.now() < searchGroundingCooldownUntil) {
    return {
      items: getFallbackOpportunities(),
      source: 'fallback',
      groundingLinks: [],
    };
  }

  const searchPrompt = `Use Google Search to find 8 to 12 currently open or upcoming internships, hackathons, and entry-level engineering jobs in India relevant to a final-year ${profile.degreeBranch} student graduating in ${profile.graduationMonth} ${profile.graduationYear} targeting "${profile.targetRole}" (${profile.targetCompanyType}).

Include a mix of internships, full-time entry-level jobs, and hackathons/hiring challenges.
For each opportunity you find in search results, list:
- Title
- Organization
- Type (internship, job, or hackathon)
- Official link URL from the search results
- Exact deadline date (YYYY-MM-DD) ONLY if explicitly stated in the search results, otherwise say "unknown" (never guess or invent a deadline)
- Eligibility
- Key required skills`;

  const searchModels = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];

  for (let idx = 0; idx < searchModels.length; idx++) {
    const modelName = searchModels[idx];
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: modelName,
          contents: searchPrompt,
          config: {
            tools: [{ googleSearch: {} }],
          },
        }),
        22000,
        `search:${modelName}`
      );

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const groundingLinks: Array<{ title: string; uri: string }> = [];
      const seenUris = new Set<string>();
      for (const chunk of chunks) {
        const uri = normalizeHttpUrl(chunk.web?.uri);
        if (uri && !seenUris.has(uri)) {
          seenUris.add(uri);
          groundingLinks.push({
            title: String(chunk.web?.title || uri),
            uri,
          });
        }
        if (groundingLinks.length >= 6) break;
      }

      const rawText = response.text ?? '';
      if (!rawText.trim()) {
        throw new Error('Empty grounded search response');
      }

      let items: OpportunityBase[] = [];
      try {
        const directParsed = extractJsonArrayOrObject(rawText);
        const directArr = Array.isArray(directParsed)
          ? directParsed
          : directParsed &&
              typeof directParsed === 'object' &&
              Array.isArray((directParsed as { opportunities?: unknown[] }).opportunities)
            ? (directParsed as { opportunities: unknown[] }).opportunities
            : [];
        items = parseCandidateRows(directArr, profile.targetRole, groundingLinks);
      } catch {
        // Grounded search returned natural text/markdown — structure it cleanly without inventing facts
        const extractResponse = await withTimeout(
          ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: `Extract ONLY the real opportunities explicitly mentioned in this Google Search grounded report into JSON.
Rules:
- Never invent deadlines: set "deadline" to null unless an exact YYYY-MM-DD date appears in the text.
- Use the URL from the text or from these verified Search URLs: ${JSON.stringify(groundingLinks)}

Grounded Report:
${rawText}`,
            config: {
              responseMimeType: 'application/json',
              responseSchema: GROUNDED_EXTRACTION_SCHEMA,
            },
          }),
          15000,
          'extract-grounded'
        );

        const extractedJson = JSON.parse(extractJsonText(extractResponse.text ?? '{}')) as {
          opportunities?: unknown[];
        };
        const rawArr = Array.isArray(extractedJson.opportunities)
          ? extractedJson.opportunities
          : [];
        items = parseCandidateRows(rawArr, profile.targetRole, groundingLinks);
      }

      if (items.length >= 4) {
        return {
          items: items.slice(0, 12),
          source: 'google-search',
          groundingLinks,
        };
      }

      throw new Error(`Insufficient grounded opportunities parsed (${items.length})`);
    } catch (err) {
      if (isQuotaOrToolError(err)) {
        searchGroundingCooldownUntil = Date.now() + 10 * 60 * 1000;
        console.info('Google Search grounding quota/limit reached; using curated fallback opportunities.');
        return {
          items: getFallbackOpportunities(),
          source: 'fallback',
          groundingLinks: [],
        };
      }

      if (idx === searchModels.length - 1) {
        console.info('Google Search grounding unavailable; using curated fallback opportunities.');
        return {
          items: getFallbackOpportunities(),
          source: 'fallback',
          groundingLinks: [],
        };
      }
    }
  }

  return {
    items: getFallbackOpportunities(),
    source: 'fallback',
    groundingLinks: [],
  };
}

async function rankOpportunitiesWithRetry(
  ai: GoogleGenAI,
  profile: IncomingProfile,
  knownGaps: Array<{ skill: string; importance: string }>,
  candidates: OpportunityBase[],
  source: 'google-search' | 'fallback'
): Promise<RankedOpportunity[]> {
  const attempts = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
  let lastError: unknown;

  const gapSummary =
    knownGaps.length > 0
      ? knownGaps.map((g) => `${g.skill} (${g.importance})`).join(', ')
      : 'Not yet generated — infer relevant gaps from student skills vs opportunity requirements.';

  const candidateJson = JSON.stringify(
    candidates.map((c) => ({
      id: c.id,
      title: c.title,
      organization: c.organization,
      type: c.type,
      eligibility: c.eligibility,
      skills: c.skills,
    }))
  );

  const projectSummary =
    profile.projects.length > 0
      ? profile.projects.map((p) => `"${p.title}": ${p.description}`).join(' | ')
      : 'None listed';

  const prompt = `Rank these ${candidates.length} opportunities for this final-year engineering student in India:

Student Name: ${profile.name}
Degree & Branch: ${profile.degreeBranch}
Graduation: ${profile.graduationMonth} ${profile.graduationYear}
Target Role: ${profile.targetRole} (${profile.targetCompanyType})
Student Skills: ${profile.currentSkills.join(', ')}
Student Projects: ${projectSummary}
Identified Skill Gaps: ${gapSummary}

Candidate Opportunities:
${candidateJson}

Strict Instructions:
1. Return a ranking object for EVERY SINGLE "id" in the candidate list above.
2. "match_score": integer 0-100 calibrated realistically against the student's current skills, projects, target role, and graduation eligibility.
3. "reason": 1 to 2 sentences explaining why it fits or stretches the student, explicitly citing at least one of the student's own named skills (${profile.currentSkills.slice(0, 5).join(', ')}) or project names.
4. "missing_skills": concise array of specific skills needed for the opportunity that the student has not demonstrated yet (empty array if none).`;

  for (let idx = 0; idx < attempts.length; idx++) {
    const modelName = attempts[idx];
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            systemInstruction:
              'You are a technical career advisor evaluating engineering job, internship, and hackathon fit for Indian final-year students. Return strictly valid JSON matching the schema.',
            responseMimeType: 'application/json',
            responseSchema: OPPORTUNITIES_RANKING_SCHEMA,
          },
        }),
        25000,
        `rank:${modelName}`
      );

      const text = extractJsonText(response.text ?? '');
      if (!text) {
        throw new Error('Empty ranking response from model.');
      }

      const parsed = JSON.parse(text) as {
        rankings?: Array<{
          id?: string;
          match_score?: number;
          reason?: string;
          missing_skills?: string[];
        }>;
      };

      if (!Array.isArray(parsed.rankings) || parsed.rankings.length === 0) {
        throw new Error('Malformed rankings array returned by model.');
      }

      const rankingMap = new Map<
        string,
        { match_score: number; reason: string; missing_skills: string[] }
      >();

      for (const r of parsed.rankings) {
        const id = String(r?.id ?? '').trim();
        if (!id || typeof r?.match_score !== 'number' || typeof r?.reason !== 'string') continue;
        rankingMap.set(id, {
          match_score: Math.max(0, Math.min(100, Math.round(r.match_score))),
          reason: r.reason.trim(),
          missing_skills: Array.isArray(r.missing_skills)
            ? r.missing_skills.map((s) => String(s).trim()).filter(Boolean)
            : [],
        });
      }

      const merged: RankedOpportunity[] = [];
      for (const candidate of candidates) {
        const rank = rankingMap.get(candidate.id);
        if (!rank) continue;
        merged.push({
          ...candidate,
          match_score: rank.match_score,
          reason: rank.reason,
          missing_skills: rank.missing_skills,
          source,
        });
      }

      if (merged.length === 0) {
        throw new Error('No candidate IDs matched in Gemini ranking response.');
      }

      merged.sort((a, b) => b.match_score - a.match_score);
      return merged;
    } catch (err) {
      lastError = err;
      const status = (err as { status?: number } | null)?.status;
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const isTransient =
        status === 429 ||
        status === 500 ||
        status === 503 ||
        msg.includes('429') ||
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('unavailable') ||
        msg.includes('high demand') ||
        msg.includes('timeout') ||
        err instanceof SyntaxError;
      if (idx < attempts.length - 1 && isTransient) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        continue;
      }
      throw lastError;
    }
  }

  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/skill-gap', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets and retry.',
      });
      return;
    }

    const body = req.body as Partial<IncomingProfile> | undefined;
    if (
      !body ||
      typeof body.name !== 'string' ||
      !body.name.trim() ||
      typeof body.targetRole !== 'string' ||
      !body.targetRole.trim() ||
      !Array.isArray(body.currentSkills) ||
      body.currentSkills.length === 0 ||
      !Array.isArray(body.projects) ||
      body.projects.length === 0
    ) {
      res.status(400).json({
        error: 'Please complete your profile (name, target role, skills, and at least one project) before analyzing.',
      });
      return;
    }

    const profile: IncomingProfile = {
      name: body.name.trim(),
      degreeBranch: typeof body.degreeBranch === 'string' ? body.degreeBranch.trim() : 'B.Tech Engineering',
      graduationMonth: typeof body.graduationMonth === 'string' ? body.graduationMonth : 'May',
      graduationYear: Number(body.graduationYear) || 2027,
      targetRole: body.targetRole.trim(),
      targetCompanyType:
        body.targetCompanyType === 'startup' ||
        body.targetCompanyType === 'product' ||
        body.targetCompanyType === 'service' ||
        body.targetCompanyType === 'any'
          ? body.targetCompanyType
          : 'product',
      currentSkills: body.currentSkills.map((s) => String(s).trim()).filter(Boolean),
      projects: body.projects
        .map((p) => ({
          title: String(p?.title ?? '').trim(),
          description: String(p?.description ?? '').trim(),
        }))
        .filter((p) => p.title && p.description),
      hoursPerWeek: Math.max(1, Math.min(80, Number(body.hoursPerWeek) || 15)),
    };

    if (profile.projects.length === 0) {
      res.status(400).json({
        error: 'Add at least one project with a title and description.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const analysis = await generateSkillGapWithRetry(ai, profile);
      res.json({ analysis });
    } catch (err) {
      console.error('Skill gap analysis error:', err);
      const mapped = getFriendlyGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/opportunities', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets and retry.',
      });
      return;
    }

    const rawBody = req.body as
      | {
          profile?: Partial<IncomingProfile>;
          gaps?: Array<{ skill?: string; importance?: string }>;
        }
      | undefined;
    const body = rawBody?.profile;

    if (
      !body ||
      typeof body.name !== 'string' ||
      !body.name.trim() ||
      typeof body.targetRole !== 'string' ||
      !body.targetRole.trim() ||
      !Array.isArray(body.currentSkills) ||
      body.currentSkills.length === 0
    ) {
      res.status(400).json({
        error: 'Complete your profile (name, target role, and skills) before matching opportunities.',
      });
      return;
    }

    const profile: IncomingProfile = {
      name: body.name.trim(),
      degreeBranch: typeof body.degreeBranch === 'string' ? body.degreeBranch.trim() : 'B.Tech Engineering',
      graduationMonth: typeof body.graduationMonth === 'string' ? body.graduationMonth : 'May',
      graduationYear: Number(body.graduationYear) || 2027,
      targetRole: body.targetRole.trim(),
      targetCompanyType:
        body.targetCompanyType === 'startup' ||
        body.targetCompanyType === 'product' ||
        body.targetCompanyType === 'service' ||
        body.targetCompanyType === 'any'
          ? body.targetCompanyType
          : 'product',
      currentSkills: body.currentSkills.map((s) => String(s).trim()).filter(Boolean),
      projects: Array.isArray(body.projects)
        ? body.projects
            .map((p) => ({
              title: String(p?.title ?? '').trim(),
              description: String(p?.description ?? '').trim(),
            }))
            .filter((p) => p.title && p.description)
        : [],
      hoursPerWeek: Math.max(1, Math.min(80, Number(body.hoursPerWeek) || 15)),
    };

    const knownGaps = Array.isArray(rawBody?.gaps)
      ? rawBody.gaps
          .map((g) => ({
            skill: String(g?.skill ?? '').trim(),
            importance: String(g?.importance ?? 'medium').trim(),
          }))
          .filter((g) => g.skill.length > 0)
      : [];

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const grounded = await fetchGroundedOpportunitiesWithFallback(ai, profile);
      const ranked = await rankOpportunitiesWithRetry(ai, profile, knownGaps, grounded.items, grounded.source);

      res.json({
        opportunities: ranked,
        source: grounded.source,
        groundingLinks: grounded.groundingLinks,
      });
    } catch (err) {
      console.error('Opportunities matching error:', err);
      const mapped = getFriendlyGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`CareerOS server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CareerOS server:', err);
  process.exit(1);
});
