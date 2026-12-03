import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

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
1. Reference the student's actual named skills (${profile.currentSkills.slice(0, 6).join(', ')}) and actual project titles/descriptions (${profile.projects.map((p) => p.title).join(', ')}) directly in readiness_reason, strengths, gap explanations, and plan tasks. Do NOT give generic boilerplate advice.
2. readiness_score must be an integer 0-100 calibrated realistically for Indian campus/off-campus hiring standards for "${profile.targetRole}" at a ${profile.targetCompanyType} company.
3. readiness_reason must be exactly one concise sentence.
4. Provide 3-5 short, concrete strengths.
5. Provide 4-6 skill gaps ordered by importance (high, medium, low). Each gap must include 2-3 specific, recognizable resources (courses, official docs, practice platforms/problem sets, or technical video series) with accurate type values.
6. Provide exactly 14 items in "plan" numbered day 1 through day 14, with realistic duration_minutes matching ~${dailyBudgetMinutes} min/day (allow lighter/heavier days between 30 and 150 minutes) and referencing how to upgrade or leverage their existing projects where applicable.`;
}

function getFriendlyGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 502,
      message: 'Gemini API authentication failed. Please check the configured API key in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'The AI diagnostic service is temporarily busy due to rate limits. Please wait a moment and try again.',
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

async function generateSkillGapWithRetry(ai: GoogleGenAI, profile: IncomingProfile) {
  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: buildPrompt(profile),
        config: {
          systemInstruction:
            'You are a senior technical hiring mentor and staff engineer advising final-year engineering students in India. Return strictly valid JSON matching the provided schema. Ground every observation in the student actual projects and skills.',
          responseMimeType: 'application/json',
          responseSchema: SKILL_GAP_RESPONSE_SCHEMA,
        },
      });

      const text = (response.text ?? '').trim();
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
        .map((item: { day?: number; task?: string; duration_minutes?: number; related_gap?: string }, idx: number) => ({
          day: typeof item.day === 'number' && item.day >= 1 && item.day <= 14 ? Math.round(item.day) : idx + 1,
          task: String(item.task ?? ''),
          duration_minutes: Math.max(15, Math.round(Number(item.duration_minutes) || 45)),
          related_gap: String(item.related_gap ?? 'Core Readiness'),
        }))
        .sort((a: { day: number }, b: { day: number }) => a.day - b.day);

      return parsed;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const isTransient = msg.includes('429') || msg.includes('503') || msg.includes('500') || msg.includes('timeout');
      if (attempt < maxAttempts && isTransient) {
        await new Promise((resolve) => setTimeout(resolve, 900));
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
