import type {
  AgentChatMessage,
  AgentMemoryFact,
  ProposedAction,
  RankedOpportunity,
  SkillGapAnalysis,
  SkillGapItem,
  StudentProfile,
  TrackedOpportunity,
  WeeklyPlanDay,
} from '../types/career';

export class ApiRequestError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
  }
}

export async function fetchSkillGapAnalysis(profile: StudentProfile): Promise<SkillGapAnalysis> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 65000);
  let response: Response;

  try {
    response = await fetch('/api/skill-gap', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(profile),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiRequestError(
        'The diagnostic took too long to respond. Please tap Retry to try again.',
        504
      );
    }
    throw new ApiRequestError(
      'Unable to reach the CareerOS server. Check your connection and try again.',
      0
    );
  } finally {
    window.clearTimeout(timeoutId);
  }

  let payload: { analysis?: SkillGapAnalysis; error?: string } | null = null;
  try {
    payload = (await response.json()) as { analysis?: SkillGapAnalysis; error?: string };
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.analysis) {
    const message =
      payload?.error ||
      'Something went wrong while analyzing your skill gap. Please try again.';
    throw new ApiRequestError(message, response.status);
  }

  return payload.analysis;
}

export interface OpportunitiesResponse {
  opportunities: RankedOpportunity[];
  source: 'google-search' | 'fallback';
  groundingLinks: Array<{ title: string; uri: string }>;
}

export async function fetchRankedOpportunities(
  profile: StudentProfile,
  gaps: SkillGapItem[] = []
): Promise<OpportunitiesResponse> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 75000);
  let response: Response;

  try {
    response = await fetch('/api/opportunities', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        profile,
        gaps: gaps.map((g) => ({
          skill: g.skill,
          importance: g.importance,
        })),
      }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiRequestError(
        'Finding and ranking opportunities timed out. Please tap Retry.',
        504
      );
    }
    throw new ApiRequestError(
      'Unable to reach the CareerOS server. Check your connection and try again.',
      0
    );
  } finally {
    window.clearTimeout(timeoutId);
  }

  let payload:
    | {
        opportunities?: RankedOpportunity[];
        source?: 'google-search' | 'fallback';
        groundingLinks?: Array<{ title: string; uri: string }>;
        error?: string;
      }
    | null = null;
  try {
    payload = (await response.json()) as {
      opportunities?: RankedOpportunity[];
      source?: 'google-search' | 'fallback';
      groundingLinks?: Array<{ title: string; uri: string }>;
      error?: string;
    };
  } catch {
    payload = null;
  }

  if (!response.ok || !Array.isArray(payload?.opportunities)) {
    const message =
      payload?.error ||
      'Unable to load matched opportunities right now. Please try again.';
    throw new ApiRequestError(message, response.status);
  }

  return {
    opportunities: payload.opportunities,
    source: payload.source === 'google-search' ? 'google-search' : 'fallback',
    groundingLinks: Array.isArray(payload.groundingLinks) ? payload.groundingLinks : [],
  };
}

export async function sendAgentChatMessage(params: {
  message: string;
  profile: StudentProfile;
  analysis: SkillGapAnalysis | null;
  completedDays: number[];
  trackedOpportunities: TrackedOpportunity[];
  opportunities: RankedOpportunity[];
  memoryFacts: AgentMemoryFact[];
  history: AgentChatMessage[];
}): Promise<{ reply: string; proposedActions: ProposedAction[] }> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 75000);
  let response: Response;

  try {
    response = await fetch('/api/agent/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...params,
        history: params.history.slice(-10),
      }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiRequestError('Career Agent timed out. Please try sending again.', 504);
    }
    throw new ApiRequestError(
      'Unable to reach CareerOS server. Check your connection and try again.',
      0
    );
  } finally {
    window.clearTimeout(timeoutId);
  }

  let payload:
    | { reply?: string; proposedActions?: ProposedAction[]; error?: string }
    | null = null;
  try {
    payload = (await response.json()) as {
      reply?: string;
      proposedActions?: ProposedAction[];
      error?: string;
    };
  } catch {
    payload = null;
  }

  if (!response.ok || typeof payload?.reply !== 'string') {
    throw new ApiRequestError(
      payload?.error || 'Unable to get a response from Career Agent right now.',
      response.status
    );
  }

  return {
    reply: payload.reply,
    proposedActions: Array.isArray(payload.proposedActions) ? payload.proposedActions : [],
  };
}

export async function generateAgentWeeklyPlan(params: {
  profile: StudentProfile;
  analysis: SkillGapAnalysis | null;
  completedDays: number[];
  trackedOpportunities: TrackedOpportunity[];
  memoryFacts: AgentMemoryFact[];
}): Promise<WeeklyPlanDay[]> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 75000);
  let response: Response;

  try {
    response = await fetch('/api/agent/weekly-plan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(params),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiRequestError('Generating your weekly plan timed out. Please try again.', 504);
    }
    throw new ApiRequestError(
      'Unable to reach CareerOS server. Check your connection and try again.',
      0
    );
  } finally {
    window.clearTimeout(timeoutId);
  }

  let payload: { days?: WeeklyPlanDay[]; error?: string } | null = null;
  try {
    payload = (await response.json()) as { days?: WeeklyPlanDay[]; error?: string };
  } catch {
    payload = null;
  }

  if (!response.ok || !Array.isArray(payload?.days)) {
    throw new ApiRequestError(
      payload?.error || 'Unable to generate your weekly plan right now.',
      response.status
    );
  }

  return payload.days;
}
