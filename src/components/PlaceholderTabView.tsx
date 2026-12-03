import { ArrowRight, Bot, Briefcase } from 'lucide-react';
import type { StudentProfile, TabId } from '../types/career';

interface PlaceholderTabViewProps {
  tab: 'opportunities' | 'career-agent';
  profile: StudentProfile;
  onNavigateTab: (tab: TabId) => void;
}

export function PlaceholderTabView({
  tab,
  profile,
  onNavigateTab,
}: PlaceholderTabViewProps) {
  const isOpportunities = tab === 'opportunities';
  const Icon = isOpportunities ? Briefcase : Bot;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-12">
      <div className="mx-auto max-w-lg text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </div>

        <p className="text-xs font-semibold tracking-wide text-slate-500">
          Coming Soon
        </p>

        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          {isOpportunities ? 'Curated Opportunities' : 'Career Agent'}
        </h1>

        <p className="text-sm leading-relaxed text-slate-600">
          {isOpportunities
            ? `Off-campus drives, internships, and ${profile.targetRole} openings matched to your ${profile.graduationMonth} ${profile.graduationYear} graduation timeline will appear here.`
            : `Interactive mock interviews, resume feedback for ${profile.projects.map((p) => p.title).join(', ') || 'your projects'}, and application Q&A are coming next.`}
        </p>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigateTab('dashboard')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Back to Dashboard
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('skill-gap')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          >
            Go to Skill Gap
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
