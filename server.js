import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import { getFallbackOpportunities } from './src/data/fallbackOpportunities.js';
const __filename = import.meta.url ? fileURLToPath(import.meta.url) : '';
const __dirname = __filename ? path.dirname(__filename) : process.cwd();
const SKILL_GAP_RESPONSE_SCHEMA = {
    type: Type.OBJECT,
    properties: {
        readiness_score: {
            type: Type.INTEGER,
            description: 'Overall placement readiness score from 0 to 100.',
        },
        readiness_reason: {
            type: Type.STRING,
            description: 'A concise one-sentence explanation for the score referencing the student skills and projects.',
        },
        strengths: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3 to 5 concise bullet-style strength statements grounded in the student actual skills and projects.',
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
                        description: 'Specific explanation tying this gap to the target role, company type, and student existing projects.',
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
                        description: 'Concrete, actionable daily task tailored to the student hours/week, projects, and skill gaps.',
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
function buildPrompt(profile) {
    const companyMap = {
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
function getFriendlyGeminiError(err) {
    const errObj = err;
    const numericStatus = typeof errObj?.status === 'number' ? errObj.status : undefined;
    const raw = err instanceof Error ? err.message : String(err);
    const lower = raw.toLowerCase();
    if (numericStatus === 400 ||
        numericStatus === 403 ||
        lower.includes('api_key_invalid') ||
        lower.includes('api key') ||
        lower.includes('permission_denied') ||
        lower.includes('403')) {
        return {
            status: 502,
            message: 'Gemini API authentication failed. Please verify GEMINI_API_KEY in Settings > Secrets and retry.',
        };
    }
    if (numericStatus === 404 || lower.includes('not_found')) {
        return {
            status: 502,
            message: 'The configured Gemini model could not be reached. Please try again shortly.',
        };
    }
    if (numericStatus === 429 ||
        lower.includes('resource_exhausted') ||
        lower.includes('429') ||
        lower.includes('quota')) {
        return {
            status: 429,
            message: 'The AI diagnostic service is temporarily busy due to rate limits. Please wait a moment and try again.',
        };
    }
    if (numericStatus === 503 ||
        lower.includes('503') ||
        lower.includes('unavailable') ||
        lower.includes('high demand')) {
        return {
            status: 503,
            message: 'The AI diagnostic service is temporarily experiencing high demand. Please tap Retry in a moment.',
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
function extractJsonText(raw) {
    const trimmed = raw.trim();
    const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
    return fenceMatch ? fenceMatch[1].trim() : trimmed;
}
function withTimeout(promise, ms, label) {
    return new Promise((resolve, reject) => {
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
async function generateSkillGapWithRetry(ai, profile) {
    const attempts = [
        'gemini-4-hydrogen',
        'gemini-3.1-flash-lite',
        'gemini-3.1-flash-lite',
    ];
    let lastError;
    for (let idx = 0; idx < attempts.length; idx++) {
        const modelName = attempts[idx];
        try {
            const response = await withTimeout(ai.models.generateContent({
                model: modelName,
                contents: buildPrompt(profile),
                config: {
                    systemInstruction: 'You are a senior technical hiring mentor and staff engineer advising final-year engineering students in India. Return strictly valid JSON matching the provided schema. Ground every observation in the student actual projects and skills.',
                    responseMimeType: 'application/json',
                    responseSchema: SKILL_GAP_RESPONSE_SCHEMA,
                },
            }), 25000, modelName);
            const text = extractJsonText(response.text ?? '');
            if (!text) {
                throw new Error('Empty response received from model.');
            }
            const parsed = JSON.parse(text);
            if (typeof parsed.readiness_score !== 'number' ||
                typeof parsed.readiness_reason !== 'string' ||
                !Array.isArray(parsed.strengths) ||
                !Array.isArray(parsed.gaps) ||
                !Array.isArray(parsed.plan)) {
                throw new Error('Malformed JSON structure returned from model.');
            }
            // Clamp score and normalize 14-day plan ordering
            parsed.readiness_score = Math.max(0, Math.min(100, Math.round(parsed.readiness_score)));
            parsed.plan = parsed.plan
                .slice(0, 14)
                .map((item, i) => ({
                day: typeof item.day === 'number' && item.day >= 1 && item.day <= 14 ? Math.round(item.day) : i + 1,
                task: String(item.task ?? ''),
                duration_minutes: Math.max(15, Math.round(Number(item.duration_minutes) || 45)),
                related_gap: String(item.related_gap ?? 'Core Readiness'),
            }))
                .sort((a, b) => a.day - b.day);
            return parsed;
        }
        catch (err) {
            lastError = err;
            const status = err?.status;
            const msg = err instanceof Error ? err.message.toLowerCase() : '';
            const isTransient = status === 429 ||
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
                        description: '1 to 2 concise sentences explaining why this fits or stretches the student, explicitly citing their own listed skills or projects.',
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
function extractJsonArrayOrObject(raw) {
    const cleaned = extractJsonText(raw);
    try {
        return JSON.parse(cleaned);
    }
    catch {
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
function normalizeOpportunityType(raw) {
    const value = String(raw ?? '').toLowerCase().trim();
    if (value.includes('intern'))
        return 'internship';
    if (value.includes('hack') || value.includes('challenge') || value.includes('contest')) {
        return 'hackathon';
    }
    return 'job';
}
function normalizeDeadline(raw) {
    if (typeof raw !== 'string')
        return null;
    const trimmed = raw.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed))
        return null;
    const parsed = Date.parse(trimmed);
    if (Number.isNaN(parsed))
        return null;
    return trimmed;
}
function normalizeHttpUrl(raw) {
    if (typeof raw !== 'string')
        return null;
    const trimmed = raw.trim();
    if (!/^https?:\/\/[^\s]+$/i.test(trimmed))
        return null;
    try {
        const u = new URL(trimmed);
        return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null;
    }
    catch {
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
function parseCandidateRows(rawArray, fallbackRole, groundingLinks) {
    const items = [];
    const seenKeys = new Set();
    for (let i = 0; i < rawArray.length; i++) {
        const row = rawArray[i];
        if (!row || typeof row !== 'object')
            continue;
        const title = String(row.title ?? '').trim();
        const organization = String(row.organization ?? '').trim();
        if (!title || !organization)
            continue;
        let link = normalizeHttpUrl(row.link);
        if (!link && groundingLinks.length > 0) {
            const orgToken = organization.toLowerCase().split(/\s+/)[0];
            const matchingChunk = groundingLinks.find((g) => g.title.toLowerCase().includes(orgToken) || g.uri.toLowerCase().includes(orgToken));
            link = matchingChunk?.uri ?? groundingLinks[i % groundingLinks.length]?.uri ?? null;
        }
        if (!link)
            continue;
        const dedupKey = `${title.toLowerCase()}::${organization.toLowerCase()}`;
        if (seenKeys.has(dedupKey))
            continue;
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
function isQuotaOrToolError(err) {
    const status = err?.status;
    const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
    return (status === 429 ||
        status === 403 ||
        status === 400 ||
        msg.includes('429') ||
        msg.includes('resource_exhausted') ||
        msg.includes('quota') ||
        msg.includes('permission_denied'));
}
async function fetchGroundedOpportunitiesWithFallback(ai, profile) {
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
            const response = await withTimeout(ai.models.generateContent({
                model: modelName,
                contents: searchPrompt,
                config: {
                    tools: [{ googleSearch: {} }],
                },
            }), 22000, `search:${modelName}`);
            const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
            const groundingLinks = [];
            const seenUris = new Set();
            for (const chunk of chunks) {
                const uri = normalizeHttpUrl(chunk.web?.uri);
                if (uri && !seenUris.has(uri)) {
                    seenUris.add(uri);
                    groundingLinks.push({
                        title: String(chunk.web?.title || uri),
                        uri,
                    });
                }
                if (groundingLinks.length >= 6)
                    break;
            }
            const rawText = response.text ?? '';
            if (!rawText.trim()) {
                throw new Error('Empty grounded search response');
            }
            let items = [];
            try {
                const directParsed = extractJsonArrayOrObject(rawText);
                const directArr = Array.isArray(directParsed)
                    ? directParsed
                    : directParsed &&
                        typeof directParsed === 'object' &&
                        Array.isArray(directParsed.opportunities)
                        ? directParsed.opportunities
                        : [];
                items = parseCandidateRows(directArr, profile.targetRole, groundingLinks);
            }
            catch {
                // Grounded search returned natural text/markdown — structure it cleanly without inventing facts
                const extractResponse = await withTimeout(ai.models.generateContent({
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
                }), 15000, 'extract-grounded');
                const extractedJson = JSON.parse(extractJsonText(extractResponse.text ?? '{}'));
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
        }
        catch (err) {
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
async function rankOpportunitiesWithRetry(ai, profile, knownGaps, candidates, source) {
    const attempts = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
    let lastError;
    const gapSummary = knownGaps.length > 0
        ? knownGaps.map((g) => `${g.skill} (${g.importance})`).join(', ')
        : 'Not yet generated — infer relevant gaps from student skills vs opportunity requirements.';
    const candidateJson = JSON.stringify(candidates.map((c) => ({
        id: c.id,
        title: c.title,
        organization: c.organization,
        type: c.type,
        eligibility: c.eligibility,
        skills: c.skills,
    })));
    const projectSummary = profile.projects.length > 0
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
            const response = await withTimeout(ai.models.generateContent({
                model: modelName,
                contents: prompt,
                config: {
                    systemInstruction: 'You are a technical career advisor evaluating engineering job, internship, and hackathon fit for Indian final-year students. Return strictly valid JSON matching the schema.',
                    responseMimeType: 'application/json',
                    responseSchema: OPPORTUNITIES_RANKING_SCHEMA,
                },
            }), 25000, `rank:${modelName}`);
            const text = extractJsonText(response.text ?? '');
            if (!text) {
                throw new Error('Empty ranking response from model.');
            }
            const parsed = JSON.parse(text);
            if (!Array.isArray(parsed.rankings) || parsed.rankings.length === 0) {
                throw new Error('Malformed rankings array returned by model.');
            }
            const rankingMap = new Map();
            for (const r of parsed.rankings) {
                const id = String(r?.id ?? '').trim();
                if (!id || typeof r?.match_score !== 'number' || typeof r?.reason !== 'string')
                    continue;
                rankingMap.set(id, {
                    match_score: Math.max(0, Math.min(100, Math.round(r.match_score))),
                    reason: r.reason.trim(),
                    missing_skills: Array.isArray(r.missing_skills)
                        ? r.missing_skills.map((s) => String(s).trim()).filter(Boolean)
                        : [],
                });
            }
            const merged = [];
            for (const candidate of candidates) {
                const rank = rankingMap.get(candidate.id);
                if (!rank)
                    continue;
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
        }
        catch (err) {
            lastError = err;
            const status = err?.status;
            const msg = err instanceof Error ? err.message.toLowerCase() : '';
            const isTransient = status === 429 ||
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
const AGENT_CHAT_RESPONSE_SCHEMA = {
    type: Type.OBJECT,
    properties: {
        reply: {
            type: Type.STRING,
            description: 'Specific, actionable response referencing this student’s actual profile, skills, projects, skill gaps, plan progress, and tracked applications.',
        },
        proposed_actions: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    type: {
                        type: Type.STRING,
                        enum: ['add_task', 'track_opportunity', 'change_status', 'generate_weekly_plan'],
                        description: 'Suggested workspace action type.',
                    },
                    title: {
                        type: Type.STRING,
                        description: 'Short card headline (e.g., "Add Redis caching task to Day 2").',
                    },
                    description: {
                        type: Type.STRING,
                        description: 'One concise sentence explaining why this action helps right now.',
                    },
                    task_title: { type: Type.STRING },
                    task_category: {
                        type: Type.STRING,
                        enum: ['learn', 'build', 'apply', 'network'],
                    },
                    task_minutes: { type: Type.INTEGER },
                    task_day: {
                        type: Type.INTEGER,
                        description: 'Target day 1 through 7. Spread multiple suggested tasks across distinct days (e.g., 1, 2, 3) rather than placing all tasks on Day 1.',
                    },
                    opportunity_id: { type: Type.STRING },
                    opportunity_title: { type: Type.STRING },
                    organization: { type: Type.STRING },
                    opportunity_type: {
                        type: Type.STRING,
                        enum: ['internship', 'job', 'hackathon'],
                    },
                    opportunity_link: { type: Type.STRING },
                    target_column: {
                        type: Type.STRING,
                        enum: ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'],
                    },
                },
                required: ['type', 'title', 'description'],
            },
            description: '0 to 3 concrete suggested actions the student can accept or dismiss.',
        },
    },
    required: ['reply', 'proposed_actions'],
};
const WEEKLY_PLAN_RESPONSE_SCHEMA = {
    type: Type.OBJECT,
    properties: {
        days: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    day: {
                        type: Type.INTEGER,
                        description: 'Day number 1 through 7.',
                    },
                    label: {
                        type: Type.STRING,
                        description: 'Short day label and theme (e.g., "Day 1 · DSA & Urgent Applications").',
                    },
                    actions: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                title: {
                                    type: Type.STRING,
                                    description: 'Specific task tied to student skills, gaps, projects, or tracked deadlines.',
                                },
                                category: {
                                    type: Type.STRING,
                                    enum: ['learn', 'build', 'apply', 'network'],
                                },
                                minutes: {
                                    type: Type.INTEGER,
                                    description: 'Duration in minutes.',
                                },
                            },
                            required: ['title', 'category', 'minutes'],
                        },
                        description: '1 to 3 concrete actions for this day.',
                    },
                },
                required: ['day', 'label', 'actions'],
            },
            description: 'Exactly 7 days numbered 1 through 7.',
        },
    },
    required: ['days'],
};
function sanitizeIncomingProfile(body) {
    if (!body ||
        typeof body.name !== 'string' ||
        !body.name.trim() ||
        typeof body.targetRole !== 'string' ||
        !body.targetRole.trim()) {
        return null;
    }
    return {
        name: body.name.trim(),
        degreeBranch: typeof body.degreeBranch === 'string' ? body.degreeBranch.trim() : 'B.Tech Engineering',
        graduationMonth: typeof body.graduationMonth === 'string' ? body.graduationMonth : 'May',
        graduationYear: Number(body.graduationYear) || 2027,
        targetRole: body.targetRole.trim(),
        targetCompanyType: body.targetCompanyType === 'startup' ||
            body.targetCompanyType === 'product' ||
            body.targetCompanyType === 'service' ||
            body.targetCompanyType === 'any'
            ? body.targetCompanyType
            : 'product',
        currentSkills: Array.isArray(body.currentSkills)
            ? body.currentSkills.map((s) => String(s).trim()).filter(Boolean)
            : [],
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
}
function formatAgentContextBlock(params) {
    const { profile, analysis, completedDays, trackedOpportunities, opportunities, memoryFacts } = params;
    const projectLines = profile.projects.length > 0
        ? profile.projects.map((p) => `"${p.title}": ${p.description}`).join(' | ')
        : 'None listed';
    const completedSet = new Set(completedDays);
    const planTotal = analysis?.plan?.length ?? 0;
    const remainingPlan = (analysis?.plan ?? [])
        .filter((d) => !completedSet.has(d.day))
        .slice(0, 3)
        .map((d) => `Day ${d.day}: ${d.task} (${d.duration_minutes}m)`)
        .join(' | ');
    const skillGapSummary = analysis
        ? `Readiness ${analysis.readiness_score}/100 (${analysis.readiness_reason}). Strengths: ${analysis.strengths.join('; ')}. Gaps: ${analysis.gaps
            .map((g) => `${g.skill} [${g.importance}]`)
            .join(', ')}. 14-Day Plan Progress: ${completedDays.length}/${planTotal} days completed.${remainingPlan ? ` Next remaining days: ${remainingPlan}` : ''}`
        : 'Skill gap diagnostic not yet run.';
    const trackedLines = trackedOpportunities.length > 0
        ? trackedOpportunities
            .map((t) => `id=${t.id} | ${t.opportunity.title} at ${t.opportunity.organization} [${t.column}] | deadline=${t.opportunity.deadline ?? 'unknown'} | reminder=${t.reminderDate || 'none'} | note=${t.note || 'none'}`)
            .join('\n')
        : 'No applications tracked yet.';
    const topOpportunitiesLines = opportunities.length > 0
        ? opportunities
            .slice(0, 6)
            .map((o) => `id=${o.id} | ${o.title} at ${o.organization} (${o.type}, match ${o.match_score}%, deadline=${o.deadline ?? 'unknown'}, link=${o.link})`)
            .join('\n')
        : 'No opportunity list loaded yet.';
    const memoryLines = memoryFacts.length > 0
        ? memoryFacts.map((m) => `- ${m.label}: ${m.value}`).join('\n')
        : 'Student cleared all memory items.';
    return `STUDENT PROFILE:
Name: ${profile.name}
Degree: ${profile.degreeBranch} (Graduating ${profile.graduationMonth} ${profile.graduationYear})
Target Role: ${profile.targetRole} (${profile.targetCompanyType})
Hours Available/Week: ${profile.hoursPerWeek}
Skills: ${profile.currentSkills.join(', ') || 'None'}
Projects: ${projectLines}

AGENT MEMORY ("What I know about you" — edited/curated by the student):
${memoryLines}

SKILL GAP & 14-DAY PLAN PROGRESS:
${skillGapSummary}

TRACKED APPLICATIONS:
${trackedLines}

TOP MATCHED OPPORTUNITIES AVAILABLE TO TRACK:
${topOpportunitiesLines}`;
}
async function generateAgentChatWithRetry(ai, payload) {
    const attempts = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite', 'gemini-3.1-flash-lite'];
    let lastError;
    const recentHistory = payload.history.slice(-10);
    const historyText = recentHistory.length > 0
        ? recentHistory.map((m) => `${m.role.toUpperCase()}: ${m.content}`).join('\n')
        : '(No prior messages)';
    const contextBlock = formatAgentContextBlock(payload);
    const prompt = `${contextBlock}

RECENT CONVERSATION (last ${recentHistory.length} messages):
${historyText}

CURRENT STUDENT MESSAGE:
${payload.message}

Instructions:
1. Answer specifically for ${payload.profile.name}, referencing their real skills, projects, gaps, 14-day progress, memory facts, and tracked applications where relevant. Do not give generic advice.
2. When appropriate (for example, if they ask what to do next, mention an interview/application update, or ask for opportunities/tasks), include 0 to 3 concrete "proposed_actions" of type:
   - "generate_weekly_plan": suggest this whenever the student asks for a 7-day execution plan, weekly schedule, or says they do not know what to learn this week (accepting it populates all 7 days with AI-generated tasks).
   - "add_task": include task_title, task_category (learn|build|apply|network), task_minutes (15-180), task_day (1-7). If suggesting 2 or 3 tasks, assign distinct days (e.g. task_day 1, 2, 3) so Day 2 and later days receive balanced tasks.
   - "track_opportunity": include opportunity_id (prefer a matching id from TOP MATCHED OPPORTUNITIES above if relevant), opportunity_title, organization, opportunity_type (internship|job|hackathon), opportunity_link
   - "change_status": include opportunity_id (matching a TRACKED APPLICATIONS id above), opportunity_title, target_column (Saved|Applied|Interview|Offer|Rejected)
3. If the student asks for a full 7-day execution plan or says they do not know what to learn, give a clear summary AND include a "generate_weekly_plan" proposed action so they can populate all 7 days in one click.
4. If the student is just asking a conceptual or feedback question where no workspace change is needed, return an empty array for "proposed_actions".`;
    const validActionTypes = new Set([
        'add_task',
        'track_opportunity',
        'change_status',
        'generate_weekly_plan',
    ]);
    const validCategories = new Set(['learn', 'build', 'apply', 'network']);
    const validColumns = new Set(['Saved', 'Applied', 'Interview', 'Offer', 'Rejected']);
    const validOppTypes = new Set(['internship', 'job', 'hackathon']);
    for (let idx = 0; idx < attempts.length; idx++) {
        const modelName = attempts[idx];
        try {
            const response = await withTimeout(ai.models.generateContent({
                model: modelName,
                contents: prompt,
                config: {
                    systemInstruction: 'You are CareerOS Career Agent, a pragmatic placement mentor for final-year engineering students in India. Always answer specifically using the provided student context and return strictly valid JSON matching the schema.',
                    responseMimeType: 'application/json',
                    responseSchema: AGENT_CHAT_RESPONSE_SCHEMA,
                },
            }), 25000, `agent-chat:${modelName}`);
            const text = extractJsonText(response.text ?? '');
            if (!text) {
                throw new Error('Empty chat response from model.');
            }
            const parsed = JSON.parse(text);
            if (typeof parsed.reply !== 'string' || !parsed.reply.trim()) {
                throw new Error('Malformed chat reply JSON.');
            }
            const stamp = Date.now();
            let addTaskOrdinal = 0;
            const proposedActions = Array.isArray(parsed.proposed_actions)
                ? parsed.proposed_actions
                    .slice(0, 3)
                    .map((raw, i) => {
                    const type = String(raw?.type ?? '');
                    const title = String(raw?.title ?? '').trim();
                    const description = String(raw?.description ?? '').trim();
                    if (!validActionTypes.has(type) || !title || !description)
                        return null;
                    const cat = String(raw?.task_category ?? 'learn');
                    const col = String(raw?.target_column ?? '');
                    const oppType = String(raw?.opportunity_type ?? 'job');
                    const rawLink = normalizeHttpUrl(raw?.opportunity_link);
                    let assignedTaskDay = 1;
                    if (type === 'add_task') {
                        addTaskOrdinal += 1;
                        assignedTaskDay =
                            typeof raw?.task_day === 'number' && Number.isFinite(raw.task_day)
                                ? Math.max(1, Math.min(7, Math.round(raw.task_day)))
                                : ((addTaskOrdinal - 1) % 7) + 1;
                    }
                    return {
                        id: `act-${stamp}-${i + 1}`,
                        type,
                        title,
                        description,
                        status: 'pending',
                        taskTitle: raw?.task_title ? String(raw.task_title).trim() : undefined,
                        taskCategory: validCategories.has(cat) ? cat : 'learn',
                        taskMinutes: typeof raw?.task_minutes === 'number'
                            ? Math.max(15, Math.min(240, Math.round(raw.task_minutes)))
                            : 45,
                        taskDay: assignedTaskDay,
                        opportunityId: raw?.opportunity_id ? String(raw.opportunity_id).trim() : undefined,
                        opportunityTitle: raw?.opportunity_title
                            ? String(raw.opportunity_title).trim()
                            : undefined,
                        organization: raw?.organization ? String(raw.organization).trim() : undefined,
                        opportunityType: validOppTypes.has(oppType) ? oppType : 'job',
                        opportunityLink: rawLink ?? undefined,
                        targetColumn: validColumns.has(col) ? col : undefined,
                    };
                })
                    .filter((item) => item !== null)
                : [];
            return {
                reply: parsed.reply.trim(),
                proposedActions,
            };
        }
        catch (err) {
            lastError = err;
            const status = err?.status;
            const msg = err instanceof Error ? err.message.toLowerCase() : '';
            const isTransient = status === 429 ||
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
                const delayMs = status === 429 ? (idx === 0 ? 1500 : 2500) : idx === 0 ? 800 : 1500;
                await new Promise((resolve) => setTimeout(resolve, delayMs));
                continue;
            }
            throw lastError;
        }
    }
    throw lastError;
}
async function generateWeeklyPlanWithRetry(ai, payload) {
    const attempts = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite', 'gemini-3.1-flash-lite'];
    let lastError;
    const totalWeeklyMinutes = payload.profile.hoursPerWeek * 60;
    const avgDailyMinutes = Math.max(30, Math.round(totalWeeklyMinutes / 7));
    const contextBlock = formatAgentContextBlock({
        ...payload,
        opportunities: [],
    });
    const todayIso = new Date().toISOString().slice(0, 10);
    const prompt = `${contextBlock}

Today's Date: ${todayIso}
Total Weekly Study & Job Search Budget: ${payload.profile.hoursPerWeek} hours (~${totalWeeklyMinutes} minutes total across 7 days, averaging ~${avgDailyMinutes} minutes/day).

Create a realistic, high-impact 7-day weekly plan tailored specifically to ${payload.profile.name}:
1. Return exactly 7 days numbered 1 through 7.
2. Each day must contain 1 to 3 concrete actions with:
   - "title": specific task referencing their actual skills, project names, skill gaps, or urgent tracked application deadlines/reminders.
   - "category": strictly one of "learn", "build", "apply", or "network".
   - "minutes": integer minutes per action so the full week stays realistic for their ~${totalWeeklyMinutes}-minute weekly budget.
3. Prioritize any tracked applications with upcoming deadlines or reminder dates in Days 1-3.`;
    const validCategories = new Set(['learn', 'build', 'apply', 'network']);
    for (let idx = 0; idx < attempts.length; idx++) {
        const modelName = attempts[idx];
        try {
            const response = await withTimeout(ai.models.generateContent({
                model: modelName,
                contents: prompt,
                config: {
                    systemInstruction: 'You are a technical placement strategist building realistic 7-day execution schedules for final-year engineering students in India. Return strictly valid JSON matching the schema.',
                    responseMimeType: 'application/json',
                    responseSchema: WEEKLY_PLAN_RESPONSE_SCHEMA,
                },
            }), 25000, `weekly-plan:${modelName}`);
            const text = extractJsonText(response.text ?? '');
            if (!text) {
                throw new Error('Empty weekly plan response from model.');
            }
            const parsed = JSON.parse(text);
            if (!Array.isArray(parsed.days) || parsed.days.length === 0) {
                throw new Error('Malformed weekly plan array returned by model.');
            }
            const stamp = Date.now();
            const normalizedDays = [];
            for (let i = 0; i < 7; i++) {
                const rawDay = parsed.days.find((d) => Number(d?.day) === i + 1) ?? parsed.days[i];
                const dayNum = i + 1;
                const label = rawDay && typeof rawDay.label === 'string' && rawDay.label.trim()
                    ? rawDay.label.trim()
                    : `Day ${dayNum}`;
                const rawActions = Array.isArray(rawDay?.actions) ? rawDay.actions.slice(0, 3) : [];
                const actions = rawActions
                    .map((a, aIdx) => {
                    const title = String(a?.title ?? '').trim();
                    if (!title)
                        return null;
                    const cat = String(a?.category ?? 'learn');
                    return {
                        id: `wk-${stamp}-d${dayNum}-${aIdx + 1}`,
                        title,
                        category: validCategories.has(cat) ? cat : 'learn',
                        minutes: Math.max(15, Math.min(240, Math.round(Number(a?.minutes) || 45))),
                    };
                })
                    .filter((x) => x !== null);
                normalizedDays.push({
                    day: dayNum,
                    label,
                    actions: actions.length > 0
                        ? actions
                        : [
                            {
                                id: `wk-${stamp}-d${dayNum}-1`,
                                title: `Focused ${payload.profile.targetRole} practice & application review`,
                                category: 'learn',
                                minutes: Math.max(30, Math.min(120, avgDailyMinutes)),
                            },
                        ],
                });
            }
            return normalizedDays;
        }
        catch (err) {
            lastError = err;
            const status = err?.status;
            const msg = err instanceof Error ? err.message.toLowerCase() : '';
            const isTransient = status === 429 ||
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
                const delayMs = status === 429 ? (idx === 0 ? 1500 : 2500) : idx === 0 ? 800 : 1500;
                await new Promise((resolve) => setTimeout(resolve, delayMs));
                continue;
            }
            throw lastError;
        }
    }
    throw lastError;
}
export function createApiApp() {
    const app = express();
    app.use(express.json({ limit: '1mb' }));
    app.get('/api/health', (_req, res) => {
        res.json({ ok: true });
    });
    app.post('/api/skill-gap', async (req, res) => {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
            res.status(503).json({
                error: 'Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets and retry.',
            });
            return;
        }
        const body = req.body;
        if (!body ||
            typeof body.name !== 'string' ||
            !body.name.trim() ||
            typeof body.targetRole !== 'string' ||
            !body.targetRole.trim() ||
            !Array.isArray(body.currentSkills) ||
            body.currentSkills.length === 0 ||
            !Array.isArray(body.projects) ||
            body.projects.length === 0) {
            res.status(400).json({
                error: 'Please complete your profile (name, target role, skills, and at least one project) before analyzing.',
            });
            return;
        }
        const profile = {
            name: body.name.trim(),
            degreeBranch: typeof body.degreeBranch === 'string' ? body.degreeBranch.trim() : 'B.Tech Engineering',
            graduationMonth: typeof body.graduationMonth === 'string' ? body.graduationMonth : 'May',
            graduationYear: Number(body.graduationYear) || 2027,
            targetRole: body.targetRole.trim(),
            targetCompanyType: body.targetCompanyType === 'startup' ||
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
        }
        catch (err) {
            console.error('Skill gap analysis error:', err);
            const mapped = getFriendlyGeminiError(err);
            res.status(mapped.status).json({ error: mapped.message });
        }
    });
    app.post('/api/opportunities', async (req, res) => {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
            res.status(503).json({
                error: 'Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets and retry.',
            });
            return;
        }
        const rawBody = req.body;
        const body = rawBody?.profile;
        if (!body ||
            typeof body.name !== 'string' ||
            !body.name.trim() ||
            typeof body.targetRole !== 'string' ||
            !body.targetRole.trim() ||
            !Array.isArray(body.currentSkills) ||
            body.currentSkills.length === 0) {
            res.status(400).json({
                error: 'Complete your profile (name, target role, and skills) before matching opportunities.',
            });
            return;
        }
        const profile = {
            name: body.name.trim(),
            degreeBranch: typeof body.degreeBranch === 'string' ? body.degreeBranch.trim() : 'B.Tech Engineering',
            graduationMonth: typeof body.graduationMonth === 'string' ? body.graduationMonth : 'May',
            graduationYear: Number(body.graduationYear) || 2027,
            targetRole: body.targetRole.trim(),
            targetCompanyType: body.targetCompanyType === 'startup' ||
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
        }
        catch (err) {
            console.error('Opportunities matching error:', err);
            const mapped = getFriendlyGeminiError(err);
            res.status(mapped.status).json({ error: mapped.message });
        }
    });
    app.post('/api/agent/chat', async (req, res) => {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
            res.status(503).json({
                error: 'Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets and retry.',
            });
            return;
        }
        const rawBody = req.body;
        const message = typeof rawBody?.message === 'string' ? rawBody.message.trim() : '';
        const profile = sanitizeIncomingProfile(rawBody?.profile);
        if (!message || !profile) {
            res.status(400).json({
                error: 'Enter a message and complete your profile before chatting with Career Agent.',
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
            const result = await generateAgentChatWithRetry(ai, {
                message,
                profile,
                analysis: rawBody?.analysis ?? null,
                completedDays: Array.isArray(rawBody?.completedDays) ? rawBody.completedDays : [],
                trackedOpportunities: Array.isArray(rawBody?.trackedOpportunities)
                    ? rawBody.trackedOpportunities
                    : [],
                opportunities: Array.isArray(rawBody?.opportunities) ? rawBody.opportunities : [],
                memoryFacts: Array.isArray(rawBody?.memoryFacts) ? rawBody.memoryFacts : [],
                history: Array.isArray(rawBody?.history) ? rawBody.history.slice(-10) : [],
            });
            res.json(result);
        }
        catch (err) {
            console.error('Career agent chat error:', err);
            const mapped = getFriendlyGeminiError(err);
            res.status(mapped.status).json({ error: mapped.message });
        }
    });
    app.post('/api/agent/weekly-plan', async (req, res) => {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
            res.status(503).json({
                error: 'Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets and retry.',
            });
            return;
        }
        const rawBody = req.body;
        const profile = sanitizeIncomingProfile(rawBody?.profile);
        if (!profile) {
            res.status(400).json({
                error: 'Complete your profile before generating a weekly plan.',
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
            const days = await generateWeeklyPlanWithRetry(ai, {
                profile,
                analysis: rawBody?.analysis ?? null,
                completedDays: Array.isArray(rawBody?.completedDays) ? rawBody.completedDays : [],
                trackedOpportunities: Array.isArray(rawBody?.trackedOpportunities)
                    ? rawBody.trackedOpportunities
                    : [],
                memoryFacts: Array.isArray(rawBody?.memoryFacts) ? rawBody.memoryFacts : [],
            });
            res.json({ days });
        }
        catch (err) {
            console.error('Weekly plan generation error:', err);
            const mapped = getFriendlyGeminiError(err);
            res.status(mapped.status).json({ error: mapped.message });
        }
    });
    return app;
}
async function startServer() {
    const app = createApiApp();
    const isProd = process.env.NODE_ENV === 'production';
    if (!isProd) {
        const { createServer: createViteServer } = await import('vite');
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: 'spa',
        });
        app.use(vite.middlewares);
    }
    else {
        const distPath = path.resolve(__dirname, 'dist');
        app.use(express.static(distPath));
        app.get('/{*splat}', (_req, res) => {
            const indexFile = path.join(distPath, 'index.html');
            if (fs.existsSync(indexFile)) {
                res.sendFile(indexFile);
            }
            else {
                res.status(404).send('Build output not found.');
            }
        });
    }
    const port = Number(process.env.PORT) || 3000;
    app.listen(port, '0.0.0.0', () => {
        console.log(`CareerOS server listening on http://0.0.0.0:${port}`);
    });
}
function isMainEntrypoint() {
    if (process.env.VERCEL || !process.argv[1]) {
        return false;
    }
    try {
        return fs.realpathSync(process.argv[1]) === fs.realpathSync(__filename);
    }
    catch {
        return false;
    }
}
if (isMainEntrypoint()) {
    startServer().catch((err) => {
        console.error('Failed to start CareerOS server:', err);
        process.exit(1);
    });
}
