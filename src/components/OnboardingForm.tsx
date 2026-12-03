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
    <div className="min-h-screen bg-[#F6F7F8] px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <div className="mx-auto max-w-5xl">
        {/* Top bar */}
        <header className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E6EB] pb-5">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#525866]">
              <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-[1px] bg-[#0D665F]" />
              CareerOS · Student Setup
            </p>
            <h1 className="mt-1.5 font-display text-2xl font-bold leading-tight tracking-tight text-[#111318] sm:text-3xl text-balance">
              {isEditing ? 'Update student profile' : 'Configure placement profile'}
            </h1>
            <p className="mt-1 text-sm text-[#525866]">
              Your readiness score, skill gaps, and 14-day schedule are computed directly from these skills and projects.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleLoadDemo}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#D4D8E0] bg-white px-3.5 py-2 text-[13px] font-medium text-[#111318] transition-colors hover:border-[#9CA3AF] hover:bg-[#F9FAFB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D665F] whitespace-nowrap shrink-0"
            >
              <UserCheck className="h-4 w-4 text-[#0D665F]" aria-hidden="true" />
              Load demo student
            </button>
            {isEditing && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex min-h-[40px] items-center rounded-md px-3.5 py-2 text-[13px] font-medium text-[#525866] transition-colors hover:bg-white hover:text-[#111318] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D665F] whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
            )}
          </div>
        </header>

        <div className="grid grid-cols-1 gap-7 lg:grid-cols-[1fr_300px] lg:items-start">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="divide-y divide-[#E4E6EB] rounded-lg border border-[#E4E6EB] bg-white"
          >
            {/* Section 1: Academic Identity */}
            <section aria-labelledby="section-academics" className="p-5 sm:p-6 space-y-4">
              <div className="flex items-baseline justify-between">
                <h2
                  id="section-academics"
                  className="font-display text-[15px] font-semibold text-[#111318]"
                >
                  Academic details
                </h2>
                <span className="font-mono text-[11px] text-[#6B7280]">01</span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="student-name"
                    className="mb-1.5 block text-[13px] font-medium text-[#111318]"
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
                    className="w-full min-h-[42px] rounded-md border border-[#D4D8E0] bg-white px-3 py-2 text-sm text-[#111318] placeholder:text-[#9CA3AF] focus:border-[#0D665F] focus:outline-none focus:ring-2 focus:ring-[#0D665F]/15"
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs font-medium text-[#B91C1C]">{errors.name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="degree-branch"
                    className="mb-1.5 block text-[13px] font-medium text-[#111318]"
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
                    className="w-full min-h-[42px] rounded-md border border-[#D4D8E0] bg-white px-3 py-2 text-sm text-[#111318] placeholder:text-[#9CA3AF] focus:border-[#0D665F] focus:outline-none focus:ring-2 focus:ring-[#0D665F]/15"
                  />
                  {errors.degreeBranch && (
                    <p className="mt-1 text-xs font-medium text-[#B91C1C]">{errors.degreeBranch}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="grad-month"
                    className="mb-1.5 block text-[13px] font-medium text-[#111318]"
                  >
                    Graduation month
                  </label>
                  <select
                    id="grad-month"
                    value={draft.graduationMonth}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, graduationMonth: e.target.value }))
                    }
                    className="w-full min-h-[42px] rounded-md border border-[#D4D8E0] bg-white px-3 py-2 text-sm text-[#111318] focus:border-[#0D665F] focus:outline-none focus:ring-2 focus:ring-[#0D665F]/15"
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
                    className="mb-1.5 block text-[13px] font-medium text-[#111318]"
                  >
                    Graduation year
                  </label>
                  <select
                    id="grad-year"
                    value={draft.graduationYear}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, graduationYear: Number(e.target.value) }))
                    }
                    className="w-full min-h-[42px] rounded-md border border-[#D4D8E0] bg-white px-3 py-2 text-sm text-[#111318] tabular-nums focus:border-[#0D665F] focus:outline-none focus:ring-2 focus:ring-[#0D665F]/15"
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
            <section aria-labelledby="section-target" className="p-5 sm:p-6 space-y-4">
              <div className="flex items-baseline justify-between">
                <h2
                  id="section-target"
                  className="font-display text-[15px] font-semibold text-[#111318]"
                >
                  Target role &amp; weekly time
                </h2>
                <span className="font-mono text-[11px] text-[#6B7280]">02</span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_160px]">
                <div>
                  <label
                    htmlFor="target-role"
                    className="mb-1.5 block text-[13px] font-medium text-[#111318]"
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
                    className="w-full min-h-[42px] rounded-md border border-[#D4D8E0] bg-white px-3 py-2 text-sm text-[#111318] placeholder:text-[#9CA3AF] focus:border-[#0D665F] focus:outline-none focus:ring-2 focus:ring-[#0D665F]/15"
                  />
                  {errors.targetRole && (
                    <p className="mt-1 text-xs font-medium text-[#B91C1C]">{errors.targetRole}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="hours-per-week"
                    className="mb-1.5 block text-[13px] font-medium text-[#111318]"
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
                    className="w-full min-h-[42px] rounded-md border border-[#D4D8E0] bg-white px-3 py-2 text-sm text-[#111318] tabular-nums focus:border-[#0D665F] focus:outline-none focus:ring-2 focus:ring-[#0D665F]/15"
                  />
                  {errors.hoursPerWeek && (
                    <p className="mt-1 text-xs font-medium text-[#B91C1C]">{errors.hoursPerWeek}</p>
                  )}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-[13px] font-medium text-[#111318]">
                  Target company type
                </span>
                <div
                  role="group"
                  aria-label="Target company type"
                  className="grid grid-cols-2 gap-1.5 rounded-md border border-[#E4E6EB] bg-[#F6F7F8] p-1 sm:grid-cols-4"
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
                            ? 'bg-[#111318] font-semibold text-white'
                            : 'font-medium text-[#525866] hover:text-[#111318]'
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
            <section aria-labelledby="section-skills" className="p-5 sm:p-6 space-y-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <h2
                  id="section-skills"
                  className="font-display text-[15px] font-semibold text-[#111318]"
                >
                  Current skills
                </h2>
                <span className="font-mono text-[11px] text-[#6B7280] tabular-nums">
                  {draft.currentSkills.length} added · 03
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
                  className="flex-1 min-h-[42px] rounded-md border border-[#D4D8E0] bg-white px-3 py-2 text-sm text-[#111318] placeholder:text-[#9CA3AF] focus:border-[#0D665F] focus:outline-none focus:ring-2 focus:ring-[#0D665F]/15"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-[#D4D8E0] bg-[#F6F7F8] px-3.5 py-2 text-[13px] font-medium text-[#111318] transition-colors hover:bg-[#EFF1F4] whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add
                </button>
              </div>

              {draft.currentSkills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1" aria-label="Added skills">
                  {draft.currentSkills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 rounded-[4px] border border-[#E4E6EB] bg-[#F6F7F8] pl-2.5 pr-1 py-0.5 text-[13px] font-medium text-[#111318]"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        aria-label={`Remove ${skill}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[3px] text-[#6B7280] transition-colors hover:bg-[#E4E6EB] hover:text-[#111318]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {errors.currentSkills && (
                <p className="text-xs font-medium text-[#B91C1C]">{errors.currentSkills}</p>
              )}
            </section>

            {/* Section 4: Projects (flat hairline-divided rows, no nested gray boxes) */}
            <section aria-labelledby="section-projects" className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="section-projects"
                  className="font-display text-[15px] font-semibold text-[#111318]"
                >
                  Engineering projects
                </h2>
                <button
                  type="button"
                  onClick={handleAddProject}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-[13px] font-semibold text-[#0D665F] transition-colors hover:bg-[#0D665F]/8 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add project
                </button>
              </div>

              <div className="divide-y divide-[#EFF1F3] border-t border-[#EFF1F3]">
                {draft.projects.map((project, idx) => (
                  <div key={project.id} className="space-y-3 py-4 first:pt-3 last:pb-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-medium uppercase tracking-[0.05em] text-[#6B7280] tabular-nums">
                        Project {String(idx + 1).padStart(2, '0')}
                      </span>
                      {draft.projects.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveProject(idx)}
                          aria-label={`Remove Project ${idx + 1}`}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-[4px] px-2 py-1 text-xs font-medium text-[#6B7280] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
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
                          className="mb-1 block text-xs font-medium text-[#525866]"
                        >
                          Project title
                        </label>
                        <input
                          id={`project-title-${idx}`}
                          type="text"
                          value={project.title}
                          onChange={(e) => handleProjectChange(idx, 'title', e.target.value)}
                          placeholder="e.g., CampusQueue"
                          className="w-full min-h-[42px] rounded-md border border-[#D4D8E0] bg-white px-3 py-2 text-sm text-[#111318] placeholder:text-[#9CA3AF] focus:border-[#0D665F] focus:outline-none focus:ring-2 focus:ring-[#0D665F]/15"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`project-desc-${idx}`}
                          className="mb-1 block text-xs font-medium text-[#525866]"
                        >
                          One-line description
                        </label>
                        <input
                          id={`project-desc-${idx}`}
                          type="text"
                          value={project.description}
                          onChange={(e) => handleProjectChange(idx, 'description', e.target.value)}
                          placeholder="e.g., Real-time interview scheduler built with React, Node.js, and PostgreSQL."
                          className="w-full min-h-[42px] rounded-md border border-[#D4D8E0] bg-white px-3 py-2 text-sm text-[#111318] placeholder:text-[#9CA3AF] focus:border-[#0D665F] focus:outline-none focus:ring-2 focus:ring-[#0D665F]/15"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {errors.projects && (
                <p className="text-xs font-medium text-[#B91C1C]">{errors.projects}</p>
              )}
            </section>

            {/* Primary Submit */}
            <div className="flex flex-col-reverse gap-3 bg-[#FAFAFB] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
              {isEditing && onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="min-h-[44px] rounded-md border border-[#D4D8E0] bg-white px-5 py-2 text-sm font-medium text-[#111318] transition-colors hover:bg-[#F6F7F8]"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="min-h-[44px] rounded-md bg-[#111318] px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#272B35] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D665F]"
              >
                {isEditing ? 'Save profile changes' : 'Save & launch CareerOS'}
              </button>
            </div>
          </form>

          {/* Desktop context summary rail */}
          <aside className="rounded-lg border border-[#E4E6EB] bg-white p-5 space-y-4 lg:sticky lg:top-8">
            <div className="border-b border-[#EFF1F3] pb-3">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B7280]">
                Profile summary
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#525866]">
                Diagnostic benchmark runs strictly against these values.
              </p>
            </div>

            <dl className="divide-y divide-[#EFF1F3] text-[13px]">
              <div className="flex justify-between gap-3 py-2.5 first:pt-0">
                <dt className="text-[#525866]">Candidate</dt>
                <dd className="font-medium text-[#111318] text-right truncate">
                  {draft.name.trim() || 'Not set'}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-[#525866]">Target role</dt>
                <dd className="font-medium text-[#111318] text-right truncate">
                  {draft.targetRole.trim() || 'Not set'}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-[#525866]">Company track</dt>
                <dd className="font-medium text-[#111318] text-right">
                  {COMPANY_TYPE_LABELS[draft.targetCompanyType]}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-[#525866]">Graduation</dt>
                <dd className="font-medium text-[#111318] text-right tabular-nums">
                  {draft.graduationMonth} {draft.graduationYear}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-[#525866]">Weekly budget</dt>
                <dd className="font-mono font-medium text-[#111318] text-right tabular-nums">
                  {draft.hoursPerWeek || 0}h / wk
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-[#525866]">Skills</dt>
                <dd className="font-mono font-medium text-[#111318] text-right tabular-nums">
                  {draft.currentSkills.length}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5 last:pb-0">
                <dt className="text-[#525866]">Projects</dt>
                <dd className="font-mono font-medium text-[#111318] text-right tabular-nums">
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
