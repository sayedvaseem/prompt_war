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
    // Flush any uncommitted skill typed into the input box if user forgot to press Add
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

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <div className="mx-auto max-w-5xl">
        {/* Top bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <p className="font-display text-xl font-bold tracking-tight text-slate-900">
              CareerOS
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
              {isEditing ? 'Update your student profile' : 'Set up your placement profile'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Tell us your target role, skills, and projects so your readiness score and 14-day plan are grounded in your actual background.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleLoadDemo}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
            >
              <UserCheck className="h-4 w-4 text-blue-600" aria-hidden="true" />
              Load demo student
            </button>
            {isEditing && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex min-h-[44px] items-center rounded-xl px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px] lg:items-start">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"
          >
            {/* Section 1: Academic Identity */}
            <section aria-labelledby="section-academics" className="space-y-4">
              <h2
                id="section-academics"
                className="font-display text-base font-semibold text-slate-900"
              >
                01. Academic Details
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="student-name"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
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
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{errors.name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="degree-branch"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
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
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                  {errors.degreeBranch && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{errors.degreeBranch}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="grad-month"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Graduation month
                  </label>
                  <select
                    id="grad-month"
                    value={draft.graduationMonth}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, graduationMonth: e.target.value }))
                    }
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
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
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Graduation year
                  </label>
                  <select
                    id="grad-year"
                    value={draft.graduationYear}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, graduationYear: Number(e.target.value) }))
                    }
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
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

            <hr className="border-slate-100" />

            {/* Section 2: Target Role & Company */}
            <section aria-labelledby="section-target" className="space-y-4">
              <h2
                id="section-target"
                className="font-display text-base font-semibold text-slate-900"
              >
                02. Target Role &amp; Weekly Commitment
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_180px]">
                <div>
                  <label
                    htmlFor="target-role"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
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
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                  {errors.targetRole && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{errors.targetRole}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="hours-per-week"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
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
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                  {errors.hoursPerWeek && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{errors.hoursPerWeek}</p>
                  )}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-sm font-medium text-slate-700">
                  Target company type
                </span>
                <div
                  role="group"
                  aria-label="Target company type"
                  className="grid grid-cols-2 gap-2 sm:grid-cols-4 rounded-xl bg-slate-100 p-1"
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
                        className={`min-h-[40px] rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            <hr className="border-slate-100" />

            {/* Section 3: Current Skills (chip input) */}
            <section aria-labelledby="section-skills" className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2
                  id="section-skills"
                  className="font-display text-base font-semibold text-slate-900"
                >
                  03. Current Skills
                </h2>
                <span className="text-xs text-slate-500 tabular-nums">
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
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add
                </button>
              </div>

              {draft.currentSkills.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1" aria-label="Added skills">
                  {draft.currentSkills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 pl-3 pr-1.5 py-1 text-sm font-medium text-slate-800"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        aria-label={`Remove ${skill}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-900"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {errors.currentSkills && (
                <p className="text-xs font-medium text-rose-600">{errors.currentSkills}</p>
              )}
            </section>

            <hr className="border-slate-100" />

            {/* Section 4: Projects */}
            <section aria-labelledby="section-projects" className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="section-projects"
                  className="font-display text-base font-semibold text-slate-900"
                >
                  04. Engineering Projects
                </h2>
                <button
                  type="button"
                  onClick={handleAddProject}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-50 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add project
                </button>
              </div>

              <div className="space-y-4">
                {draft.projects.map((project, idx) => (
                  <div
                    key={project.id}
                    className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-500 tabular-nums">
                        Project {idx + 1}
                      </span>
                      {draft.projects.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveProject(idx)}
                          aria-label={`Remove Project ${idx + 1}`}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Remove
                        </button>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={`project-title-${idx}`}
                        className="mb-1 block text-xs font-medium text-slate-700"
                      >
                        Project title
                      </label>
                      <input
                        id={`project-title-${idx}`}
                        type="text"
                        value={project.title}
                        onChange={(e) => handleProjectChange(idx, 'title', e.target.value)}
                        placeholder="e.g., CampusQueue"
                        className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`project-desc-${idx}`}
                        className="mb-1 block text-xs font-medium text-slate-700"
                      >
                        One-line description
                      </label>
                      <input
                        id={`project-desc-${idx}`}
                        type="text"
                        value={project.description}
                        onChange={(e) => handleProjectChange(idx, 'description', e.target.value)}
                        placeholder="e.g., Real-time interview scheduler built with React, Node.js, and PostgreSQL."
                        className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {errors.projects && (
                <p className="text-xs font-medium text-rose-600">{errors.projects}</p>
              )}
            </section>

            {/* Primary Submit */}
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              {isEditing && onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="min-h-[48px] rounded-xl border border-slate-300 bg-white px-6 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="min-h-[48px] rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                {isEditing ? 'Save profile changes' : 'Save & launch CareerOS'}
              </button>
            </div>
          </form>

          {/* Desktop context summary rail */}
          <aside className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Profile Preview
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Your skill gap diagnostic will evaluate readiness specifically against this target.
              </p>
            </div>

            <dl className="space-y-3 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Candidate</dt>
                <dd className="font-medium text-slate-900 text-right truncate">
                  {draft.name.trim() || 'Not set'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Target role</dt>
                <dd className="font-medium text-slate-900 text-right truncate">
                  {draft.targetRole.trim() || 'Not set'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Company track</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {COMPANY_TYPE_LABELS[draft.targetCompanyType]}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Graduation</dt>
                <dd className="font-medium text-slate-900 text-right tabular-nums">
                  {draft.graduationMonth} {draft.graduationYear}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Weekly budget</dt>
                <dd className="font-medium text-slate-900 text-right tabular-nums">
                  {draft.hoursPerWeek || 0} hrs/wk
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Skills listed</dt>
                <dd className="font-medium text-slate-900 text-right tabular-nums">
                  {draft.currentSkills.length}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Projects listed</dt>
                <dd className="font-medium text-slate-900 text-right tabular-nums">
                  {draft.projects.filter((p) => p.title.trim() && p.description.trim()).length}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>
    </div>
  );
}
