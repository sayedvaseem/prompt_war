import type { SkillGapAnalysis, StudentProfile } from '../types/career';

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
  const timeoutId = window.setTimeout(() => controller.abort(), 45000);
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
