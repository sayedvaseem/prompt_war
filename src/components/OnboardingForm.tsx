import React, { useState } from 'react';
import { Plus, Trash2, UserCheck, X } from 'lucide-react';
import type { CompanyType, StudentProfile, StudentProject } from '../types/career';
import {
  addSkillChip,
  COMPANY_TYPE_LABELS,
  createDemoProfile,
  createEmptyProfile,
  GRADUATION_MONTHS,
  normalizeProfile,
  removeSkillChip,
  validateProfile,
  type ProfileValidationErrors,
} from '../utils/careerLogic';

interface OnboardingFormProps {
  initialProfile: StudentProfile | null;
  isEditing: boolean;
  onSave: (profile: StudentProfile) => void;
  onCancel?: () => void;
}

const COMPANY_OPTIONS: Array<{ value: CompanyType; label: string }> = [
  { value: 'product', label: 'Product' },
  { value: 'startup', label: 'Startup' },
  { value: 'service', label: 'Service' },
  { value: 'any', label: 'Any' },
];

const GRADUATION_YEARS = [2025, 2026, 2027, 2028, 2029, 2030];

export function OnboardingForm({
  initialProfile,
  isEditing,
  onSave,
  onCancel,
}: OnboardingFormProps) {
  const [draft, setDraft] = useState<StudentProfile>(() =>
    initialProfile
      ? {
          ...initialProfile,
          currentSkills: [...initialProfile.currentSkills],
          projects: initialProfile.projects.map((p) => ({ ...p })),
        }
      : createEmptyProfile()
  );
  const [skillInput, setSkillInput] = useState('');
  const [errors, setErrors] = useState<ProfileValidationErrors>({});

  const handleLoadDemo = () => {
    setDraft(createDemoProfile());
    setSkillInput('');
    setErrors({});
  };

  const handleAddSkill = () => {
    const parts = skillInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    let updated = draft.currentSkills;
    for (const part of parts) {
      updated = addSkillChip(updated, part);
    }
    setDraft((prev) => ({ ...prev, currentSkills: updated }));
    setSkillInput('');
    if (errors.currentSkills) {
      setErrors((prev) => ({ ...prev, currentSkills: undefined }));
    }
  };

  const handleSkillKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddSkill();
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setDraft((prev) => ({
      ...prev,
      currentSkills: removeSkillChip(prev.currentSkills, skill),
    }));
  };

  const handleProjectChange = (
    index: number,
    field: keyof Pick<StudentProject, 'title' | 'description'>,
    value: string
  ) => {
    setDraft((prev) => {
      const nextProjects = prev.projects.map((proj, idx) =>
        idx === index ? { ...proj, [field]: value } : proj
      );
      return { ...prev, projects: nextProjects };
    });
    if (errors.projects) {
      setErrors((prev) => ({ ...prev, projects: undefined }));
    }
  };

  const handleAddProject = () => {
    setDraft((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        {
          id: `proj-${Date.now()}-${prev.projects.length + 1}`,
          title: '',
          description: '',
        },
      ],
    }));
  };

  const handleRemoveProject = (index: number) => {
    setDraft((prev) => {
      if (prev.projects.length <= 1) return prev;
      return {
        ...prev,
        projects: prev.projects.filter((_, idx) => idx !== index),
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pendingSkills = skillInput.trim()
      ? addSkillChip(draft.currentSkills, skillInput.trim())
      : draft.currentSkills;

    const candidate: StudentProfile = {
      ...draft,
      currentSkills: pendingSkills,
    };

    const validation = validateProfile(candidate);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    onSave(normalizeProfile(candidate));
  };

  const validProjectsCount = draft.projects.filter(
    (p) => p.title.trim() && p.description.trim()
  ).length;

  return (
    <div className="min-h-screen bg-[#F4F7F8] px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <div className="mx-auto max-w-5xl">
        {/* Top bar */}
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#DCE4E7] pb-5">
          <div>
            <p className="font-display text-sm font-bold text-[#0F766E]">CareerOS</p>
            <h1 className="mt-1 font-display text-2xl font-bold leading-tight text-[#0F172A] sm:text-3xl text-balance">
              {isEditing ? 'Update student profile' : 'Set up your placement profile'}
            </h1>
            <p className="mt-1 text-sm text-[#334155]">
              Your readiness score, skill gaps, and 14-day schedule are built from these skills and projects.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleLoadDemo}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#BDD9D4] bg-[#EAF4F2] px-3.5 py-2 text-[13px] font-semibold text-[#0F4C46] transition-colors hover:bg-[#DCEEEB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] whitespace-nowrap shrink-0"
            >
              <UserCheck className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
              Load demo student
            </button>
            {isEditing && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex min-h-[40px] items-center rounded-md px-3.5 py-2 text-[13px] font-medium text-[#334155] transition-colors hover:bg-white hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
            )}
          </div>
        </header>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_296px] lg:items-start">
          <form onSubmit={handleSubmit} noValidate className="divide-y divide-[#E2E8F0] rounded-lg border border-[#DCE4E7] bg-white px-5 py-2 sm:px-7">
            {/* Section 1: Academic Identity */}
            <section aria-labelledby="section-academics" className="py-6 space-y-4">
              <div className="flex items-baseline justify-between">
                <h2
                  id="section-academics"
                  className="font-display text-base font-bold text-[#0F172A]"
                >
                  <span className="text-[#0F766E]">01.</span> Academic details
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="student-name"
                    className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
                  >
                    Full name
                  </label>
                  <input
                    id="student-name"
                    type="text"
                    value={draft.name}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, name: e.target.value }));
                      if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                    placeholder="e.g., Aarav Sharma"
                    className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#475569] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs font-semibold text-[#0F172A]">{errors.name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="degree-branch"
                    className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
                  >
                    Degree &amp; branch
                  </label>
                  <input
                    id="degree-branch"
                    type="text"
                    value={draft.degreeBranch}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, degreeBranch: e.target.value }));
                      if (errors.degreeBranch) {
                        setErrors((prev) => ({ ...prev, degreeBranch: undefined }));
                      }
                    }}
                    placeholder="e.g., B.Tech Computer Science"
                    className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#475569] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                  {errors.degreeBranch && (
                    <p className="mt-1 text-xs font-semibold text-[#0F172A]">{errors.degreeBranch}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="grad-month"
                    className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
                  >
                    Graduation month
                  </label>
                  <select
                    id="grad-month"
                    value={draft.graduationMonth}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, graduationMonth: e.target.value }))
                    }
                    className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  >
                    {GRADUATION_MONTHS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="grad-year"
                    className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
                  >
                    Graduation year
                  </label>
                  <select
                    id="grad-year"
                    value={draft.graduationYear}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, graduationYear: Number(e.target.value) }))
                    }
                    className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] tabular-nums focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  >
                    {GRADUATION_YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Section 2: Target Role & Company */}
            <section aria-labelledby="section-target" className="py-6 space-y-4">
              <h2
                id="section-target"
                className="font-display text-base font-bold text-[#0F172A]"
              >
                <span className="text-[#0F766E]">02.</span> Target role &amp; weekly time
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_160px]">
                <div>
                  <label
                    htmlFor="target-role"
                    className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
                  >
                    Target role
                  </label>
                  <input
                    id="target-role"
                    type="text"
                    value={draft.targetRole}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, targetRole: e.target.value }));
                      if (errors.targetRole) {
                        setErrors((prev) => ({ ...prev, targetRole: undefined }));
                      }
                    }}
                    placeholder="e.g., SDE-1, Backend Engineer, Data Analyst"
                    className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#475569] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                  {errors.targetRole && (
                    <p className="mt-1 text-xs font-semibold text-[#0F172A]">{errors.targetRole}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="hours-per-week"
                    className="mb-1.5 block text-[13px] font-medium text-[#0F172A]"
                  >
                    Hours / week
                  </label>
                  <input
                    id="hours-per-week"
                    type="number"
                    min={1}
                    max={80}
                    value={draft.hoursPerWeek}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, hoursPerWeek: Number(e.target.value) }));
                      if (errors.hoursPerWeek) {
                        setErrors((prev) => ({ ...prev, hoursPerWeek: undefined }));
                      }
                    }}
                    className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] tabular-nums focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                  {errors.hoursPerWeek && (
                    <p className="mt-1 text-xs font-semibold text-[#0F172A]">{errors.hoursPerWeek}</p>
                  )}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">
                  Target company type
                </span>
                <div
                  role="group"
                  aria-label="Target company type"
                  className="grid grid-cols-2 gap-1.5 rounded-md border border-[#DCE4E7] bg-[#F4F7F8] p-1 sm:grid-cols-4"
                >
                  {COMPANY_OPTIONS.map((opt) => {
                    const active = draft.targetCompanyType === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, targetCompanyType: opt.value }))
                        }
                        className={`min-h-[38px] rounded-[4px] px-3 py-1.5 text-[13px] transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#0F766E] font-semibold text-white'
                            : 'font-medium text-[#334155] hover:text-[#0F172A]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Section 3: Current Skills */}
            <section aria-labelledby="section-skills" className="py-6 space-y-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <h2
                  id="section-skills"
                  className="font-display text-base font-bold text-[#0F172A]"
                >
                  <span className="text-[#0F766E]">03.</span> Current skills
                </h2>
                <span className="text-xs font-medium text-[#334155] tabular-nums">
                  {draft.currentSkills.length} added
                </span>
              </div>

              <div className="flex gap-2">
                <label htmlFor="skill-chip-input" className="sr-only">
                  Add a skill
                </label>
                <input
                  id="skill-chip-input"
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={handleSkillKeyDown}
                  placeholder="Type a skill (e.g., React, C++, Docker) and press Enter"
                  className="flex-1 min-h-[42px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#475569] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-[#F4F7F8] px-3.5 py-2 text-[13px] font-semibold text-[#0F172A] transition-colors hover:bg-[#EAF4F2] hover:border-[#BDD9D4] whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
                  Add
                </button>
              </div>

              {draft.currentSkills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1" aria-label="Added skills">
                  {draft.currentSkills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 rounded-[4px] border border-[#BDD9D4] bg-[#EAF4F2] pl-2.5 pr-1 py-0.5 text-[13px] font-medium text-[#0F4C46]"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        aria-label={`Remove ${skill}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[3px] text-[#0F766E] transition-colors hover:bg-[#D5EAE6] hover:text-[#0F172A]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {errors.currentSkills && (
                <p className="text-xs font-semibold text-[#0F172A]">{errors.currentSkills}</p>
              )}
            </section>

            {/* Section 4: Projects */}
            <section aria-labelledby="section-projects" className="py-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="section-projects"
                  className="font-display text-base font-bold text-[#0F172A]"
                >
                  <span className="text-[#0F766E]">04.</span> Engineering projects
                </h2>
                <button
                  type="button"
                  onClick={handleAddProject}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-[13px] font-semibold text-[#0F766E] transition-colors hover:bg-[#EAF4F2] whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add project
                </button>
              </div>

              <div className="divide-y divide-[#E2E8F0]">
                {draft.projects.map((project, idx) => (
                  <div key={project.id} className="space-y-3 py-4 first:pt-1 last:pb-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#334155] tabular-nums">
                        Project {String(idx + 1).padStart(2, '0')}
                      </span>
                      {draft.projects.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveProject(idx)}
                          aria-label={`Remove Project ${idx + 1}`}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-[4px] px-2 py-1 text-xs font-medium text-[#334155] transition-colors hover:bg-[#F4F7F8] hover:text-[#0F172A]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-[200px_1fr]">
                      <div>
                        <label
                          htmlFor={`project-title-${idx}`}
                          className="mb-1 block text-xs font-medium text-[#334155]"
                        >
                          Project title
                        </label>
                        <input
                          id={`project-title-${idx}`}
                          type="text"
                          value={project.title}
                          onChange={(e) => handleProjectChange(idx, 'title', e.target.value)}
                          placeholder="e.g., CampusQueue"
                          className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#475569] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`project-desc-${idx}`}
                          className="mb-1 block text-xs font-medium text-[#334155]"
                        >
                          One-line description
                        </label>
                        <input
                          id={`project-desc-${idx}`}
                          type="text"
                          value={project.description}
                          onChange={(e) => handleProjectChange(idx, 'description', e.target.value)}
                          placeholder="e.g., Real-time interview scheduler built with React, Node.js, and PostgreSQL."
                          className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#475569] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {errors.projects && (
                <p className="text-xs font-semibold text-[#0F172A]">{errors.projects}</p>
              )}
            </section>

            {/* Primary Submit */}
            <div className="flex flex-col-reverse gap-3 py-6 sm:flex-row sm:justify-end">
              {isEditing && onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="min-h-[44px] rounded-md border border-[#CBD5E1] bg-white px-5 py-2 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#F4F7F8]"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="min-h-[44px] rounded-md bg-[#0F766E] px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0D5D57] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                {isEditing ? 'Save profile changes' : 'Save & launch CareerOS'}
              </button>
            </div>
          </form>

          {/* Desktop summary panel */}
          <aside className="rounded-lg border border-[#BDD9D4] bg-[#EAF4F2] p-5 space-y-4 lg:sticky lg:top-8">
            <div className="border-b border-[#C6DFDA] pb-3">
              <h2 className="font-display text-sm font-bold text-[#0F4C46]">
                Profile summary
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#334155]">
                Diagnostic benchmark runs against these details.
              </p>
            </div>

            <dl className="divide-y divide-[#CFE4E0] text-[13px]">
              <div className="flex justify-between gap-3 py-2.5 first:pt-0">
                <dt className="text-[#334155]">Candidate</dt>
                <dd className="font-semibold text-[#0F172A] text-right truncate">
                  {draft.name.trim() || 'Not set'}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-[#334155]">Target role</dt>
                <dd className="font-semibold text-[#0F172A] text-right truncate">
                  {draft.targetRole.trim() || 'Not set'}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-[#334155]">Company track</dt>
                <dd className="font-semibold text-[#0F172A] text-right">
                  {COMPANY_TYPE_LABELS[draft.targetCompanyType]}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-[#334155]">Graduation</dt>
                <dd className="font-semibold text-[#0F172A] text-right tabular-nums">
                  {draft.graduationMonth} {draft.graduationYear}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-[#334155]">Weekly budget</dt>
                <dd className="font-semibold text-[#0F766E] text-right tabular-nums">
                  {draft.hoursPerWeek || 0}h / wk
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-[#334155]">Skills</dt>
                <dd className="font-semibold text-[#0F172A] text-right tabular-nums">
                  {draft.currentSkills.length}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5 last:pb-0">
                <dt className="text-[#334155]">Projects</dt>
                <dd className="font-semibold text-[#0F172A] text-right tabular-nums">
                  {validProjectsCount}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>
    </div>
  );
}
