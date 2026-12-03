import { useState } from "react";
import { ArrowLeft, ArrowRight, Compass, Plus, Sparkles, X } from "lucide-react";
import type { EducationYear, StudentProfile } from "../types/pathora";

interface OnboardingViewProps {
  initialProfile: StudentProfile | null;
  isEditing: boolean;
  isDemoProfile?: boolean;
  onComplete: (profile: StudentProfile) => void;
  onExploreDemo?: () => void;
  onCancel?: () => void;
}

const EDUCATION_YEARS: EducationYear[] = [
  "1st Year",
  "2nd Year",
  "3rd Year",
  "4th Year / Final",
  "Postgraduate",
];

const SUGGESTED_SKILLS = [
  "Python",
  "TypeScript",
  "React",
  "SQL",
  "Java",
  "C++",
  "Figma",
  "Excel / Sheets",
  "Git & GitHub",
  "HTML & CSS",
  "Node.js",
  "Statistics",
];

const SUGGESTED_INTERESTS = [
  "Web Development",
  "Applied AI & ML",
  "UI/UX Design",
  "Data Analytics",
  "Product Strategy",
  "Cloud & Security",
  "FinTech",
  "EdTech",
  "Open Source",
];

const GOAL_EXAMPLES = [
  "Land a software engineering internship and build production full-stack apps",
  "Transition into an Applied AI / ML Engineer role by graduation",
  "Build a UI/UX Product Design portfolio and join a product team",
  "Become a Data Analyst skilled in SQL, Python, and business dashboards",
];

export function OnboardingView({
  initialProfile,
  isEditing,
  isDemoProfile = false,
  onComplete,
  onExploreDemo,
  onCancel,
}: OnboardingViewProps) {
  const [showWelcomeChoice, setShowWelcomeChoice] = useState(!isEditing);
  const [name, setName] = useState(initialProfile?.name ?? "");
  const [educationYear, setEducationYear] = useState<EducationYear>(
    initialProfile?.educationYear ?? "2nd Year"
  );
  const [branch, setBranch] = useState(initialProfile?.branch ?? "");
  const [skills, setSkills] = useState<string[]>(initialProfile?.skills ?? []);
  const [skillInput, setSkillInput] = useState("");
  const [interests, setInterests] = useState<string[]>(
    initialProfile?.interests ?? []
  );
  const [interestInput, setInterestInput] = useState("");
  const [careerGoal, setCareerGoal] = useState(
    initialProfile?.careerGoal ?? ""
  );
  const [targetCareer, setTargetCareer] = useState(
    initialProfile?.targetCareer ?? initialProfile?.careerGoal ?? ""
  );
  const [targetManuallyEdited, setTargetManuallyEdited] = useState(
    Boolean(
      initialProfile?.targetCareer &&
        initialProfile?.careerGoal &&
        initialProfile.targetCareer.trim().toLowerCase() !==
          initialProfile.careerGoal.trim().toLowerCase()
    )
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const addSkillTag = (value: string) => {
    const clean = value.trim();
    if (!clean) return;
    if (!skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSkills((prev) => [...prev, clean]);
    }
    setSkillInput("");
    setErrors((prev) => ({ ...prev, skills: "" }));
  };

  const removeSkillTag = (value: string) => {
    setSkills((prev) => prev.filter((s) => s !== value));
  };

  const toggleInterestTag = (value: string) => {
    const clean = value.trim();
    if (!clean) return;
    setInterests((prev) =>
      prev.some((i) => i.toLowerCase() === clean.toLowerCase())
        ? prev.filter((i) => i.toLowerCase() !== clean.toLowerCase())
        : [...prev, clean]
    );
    setErrors((prev) => ({ ...prev, interests: "" }));
  };

  const addCustomInterest = () => {
    const clean = interestInput.trim();
    if (!clean) return;
    if (!interests.some((i) => i.toLowerCase() === clean.toLowerCase())) {
      setInterests((prev) => [...prev, clean]);
    }
    setInterestInput("");
    setErrors((prev) => ({ ...prev, interests: "" }));
  };

  const validateAndSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (name.trim().length < 2) {
      nextErrors.name = "Please enter your full name (at least 2 characters).";
    }
    if (branch.trim().length < 2) {
      nextErrors.branch = "Please enter your academic branch or major.";
    }
    if (skills.length === 0) {
      nextErrors.skills = "Add at least one current skill (or pick from suggestions).";
    }
    if (interests.length === 0) {
      nextErrors.interests = "Select or enter at least one area of interest.";
    }
    if (careerGoal.trim().length < 10) {
      nextErrors.careerGoal =
        "Describe your career goal in at least 10 characters so we can tailor your roadmap.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const resolvedTarget = isEditing
      ? targetCareer.trim() || careerGoal.trim()
      : careerGoal.trim();

    const profile: StudentProfile = {
      name: name.trim(),
      educationYear,
      branch: branch.trim(),
      skills,
      interests,
      careerGoal: careerGoal.trim(),
      targetCareer: resolvedTarget,
      onboardedAt: initialProfile?.onboardedAt ?? new Date().toISOString(),
    };

    onComplete(profile);
  };

  return (
    <div className="min-h-screen bg-[#101010] ember-ambient-bg text-[#FFF1E8] px-4 py-8 sm:px-6 lg:px-8 flex items-start justify-center">
      <div className="w-full max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#3B302B]">
          <div>
            <div className="flex items-center gap-2.5">
              <img
                src="/pathora-logo.png"
                alt="PATHORA logo"
                className="h-9 w-9 object-contain shrink-0"
              />
              <span className="font-display text-xl font-bold tracking-tight">
                PATHORA
              </span>
            </div>
            <p className="mt-1.5 text-sm text-[#FFD0AE]">
              From confusion to career clarity.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {!isEditing && !showWelcomeChoice && (
              <button
                type="button"
                onClick={() => setShowWelcomeChoice(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium ember-btn-secondary text-[#B9A69B] hover:text-[#FFF1E8] whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            )}
            {isEditing && !isDemoProfile && onExploreDemo && (
              <button
                type="button"
                onClick={onExploreDemo}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#FF743D]/35 bg-[#FF743D]/10 text-[#FFD0AE] hover:bg-[#FF743D]/20 transition-colors whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#FFAA79]" />
                <span>Explore Demo</span>
              </button>
            )}
            {isEditing && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 rounded-lg text-xs font-medium ember-btn-secondary whitespace-nowrap"
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        {!isEditing && showWelcomeChoice ? (
          <div className="mt-8 space-y-6">
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#FFF1E8] text-balance">
                Welcome to PATHORA
              </h1>
              <p className="text-sm text-[#B9A69B]">
                Explore a populated student workspace right away, or start fresh with your own profile.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
              <section className="ember-card-hero rounded-xl p-6 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <p className="text-[11px] font-mono tracking-wide text-[#FFAA79]">
                    SAMPLE DEMO PROFILE
                  </p>
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#FFF1E8]">
                      Explore Demo
                    </h2>
                    <p className="mt-1.5 text-sm text-[#E4D6CD] leading-relaxed">
                      Load a complete fictional student profile (Aarav Mehta · 3rd Year CS targeting Full-Stack Software Engineer).
                    </p>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#B9A69B] pt-1">
                    <li>• Realistic sample skills, career matches &amp; interests</li>
                    <li>• Pre-filled roadmap progress &amp; portfolio projects</li>
                    <li>• All eight modules ready to test immediately</li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onExploreDemo?.()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold ember-btn-primary whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FFF1E8]"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Explore Demo</span>
                </button>
              </section>

              <section className="ember-card rounded-xl p-6 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <p className="text-[11px] font-mono tracking-wide text-[#8D7A70]">
                    PERSONAL WORKSPACE
                  </p>
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#FFF1E8]">
                      Start Fresh
                    </h2>
                    <p className="mt-1.5 text-sm text-[#B9A69B] leading-relaxed">
                      Begin normal onboarding without sample data and tailor PATHORA to your real goals.
                    </p>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#B9A69B] pt-1">
                    <li>• Enter your academic branch, skills &amp; interests</li>
                    <li>• Build a clean personal skill gap &amp; roadmap</li>
                    <li>• Saved privately in your browser</li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => setShowWelcomeChoice(false)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold ember-btn-secondary whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FF743D]"
                >
                  <Compass className="h-4 w-4 text-[#FF743D]" />
                  <span>Start Fresh</span>
                </button>
              </section>
            </div>

            <p className="text-xs text-[#8D7A70]">
              Exploring the demo never overwrites existing browser data, and you can reset or exit Demo Mode at any time.
            </p>
          </div>
        ) : (
        <form
          onSubmit={validateAndSubmit}
          noValidate
          className="mt-6 ember-card rounded-xl p-6 sm:p-7 space-y-5"
        >
          <div className="space-y-1.5">
            {isEditing && isDemoProfile && (
              <p className="text-[11px] font-mono text-[#FFAA79]">
                SAMPLE DEMO PROFILE
              </p>
            )}
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#FFF1E8] text-balance">
              {isEditing
                ? "Update your student profile"
                : "Set up your career operating system"}
            </h2>
            <p className="text-sm text-[#B9A69B]">
              Everything stays saved in your browser. Your profile powers career recommendations, skill gap checks, roadmaps, and project ideas.
            </p>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="student-name"
                className="block text-sm font-medium text-[#FFD0AE] mb-1.5"
              >
                Full Name
              </label>
              <input
                id="student-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((p) => ({ ...p, name: "" }));
                }}
                placeholder="e.g. Maya Patel"
                className="w-full px-3.5 py-2.5 rounded-xl ember-input text-sm"
              />
              {errors.name && (
                <p className="mt-1.5 text-xs text-[#FF965F]">{errors.name}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="education-year"
                className="block text-sm font-medium text-[#FFD0AE] mb-1.5"
              >
                Education Year
              </label>
              <select
                id="education-year"
                value={educationYear}
                onChange={(e) => setEducationYear(e.target.value as EducationYear)}
                className="w-full px-3.5 py-2.5 rounded-xl ember-input text-sm"
              >
                {EDUCATION_YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="student-branch"
              className="block text-sm font-medium text-[#FFD0AE] mb-1.5"
            >
              Branch / Major
            </label>
            <input
              id="student-branch"
              type="text"
              value={branch}
              onChange={(e) => {
                setBranch(e.target.value);
                if (errors.branch) setErrors((p) => ({ ...p, branch: "" }));
              }}
              placeholder="e.g. Computer Science, Electronics, Mechanical, Design, Business"
              className="w-full px-3.5 py-2.5 rounded-xl ember-input text-sm"
            />
            {errors.branch && (
              <p className="mt-1.5 text-xs text-[#FF965F]">{errors.branch}</p>
            )}
          </div>

          {/* Skills */}
          <div>
            <label
              htmlFor="skill-input"
              className="block text-sm font-medium text-[#FFD0AE] mb-1.5"
            >
              Current Skills
            </label>
            <div className="flex gap-2">
              <input
                id="skill-input"
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSkillTag(skillInput);
                  }
                }}
                placeholder="Type a skill and press Add (e.g. Python, Figma, SQL)"
                className="flex-1 px-3.5 py-2.5 rounded-xl ember-input text-sm"
              />
              <button
                type="button"
                onClick={() => addSkillTag(skillInput)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium ember-btn-secondary text-[#FFD0AE] whitespace-nowrap"
              >
                <Plus className="h-4 w-4 text-[#FF965F]" />
                <span>Add</span>
              </button>
            </div>

            {skills.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => removeSkillTag(skill)}
                    aria-label={`Remove ${skill}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#29211E] text-[#FFD0AE] border border-[#FF965F]/35 hover:border-[#FF743D] transition-colors"
                  >
                    <span>{skill}</span>
                    <X className="h-3 w-3 text-[#FF965F]" />
                  </button>
                ))}
              </div>
            )}

            <div className="mt-3">
              <p className="text-xs text-[#B9A69B] mb-2">Quick add:</p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_SKILLS.filter(
                  (s) => !skills.some((ex) => ex.toLowerCase() === s.toLowerCase())
                ).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => addSkillTag(s)}
                    className="px-2.5 py-1 rounded-lg text-xs text-[#B9A69B] bg-[#171413] hover:text-[#FFF1E8] hover:border-[#56453E] border border-[#3B302B] transition-colors"
                  >
                    + {s}
                  </button>
                ))}
              </div>
            </div>
            {errors.skills && (
              <p className="mt-1.5 text-xs text-[#FF965F]">{errors.skills}</p>
            )}
          </div>

          {/* Interests */}
          <div>
            <label
              htmlFor="interest-input"
              className="block text-sm font-medium text-[#FFD0AE] mb-1.5"
            >
              Areas of Interest
            </label>
            <div className="flex flex-wrap gap-2 mb-3">
              {SUGGESTED_INTERESTS.map((interest) => {
                const selected = interests.some(
                  (i) => i.toLowerCase() === interest.toLowerCase()
                );
                return (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => toggleInterestTag(interest)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      selected
                        ? "bg-[#FF743D]/15 border-[#FF743D]/55 text-[#FFF1E8]"
                        : "bg-[#171413] text-[#B9A69B] border-[#3B302B] hover:text-[#FFF1E8] hover:border-[#56453E]"
                    }`}
                  >
                    {interest}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2">
              <input
                id="interest-input"
                type="text"
                value={interestInput}
                onChange={(e) => setInterestInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomInterest();
                  }
                }}
                placeholder="Add another interest (e.g. Robotics, Healthcare Tech)"
                className="flex-1 px-3.5 py-2 rounded-lg ember-input text-sm"
              />
              <button
                type="button"
                onClick={addCustomInterest}
                className="px-4 py-2 rounded-lg text-xs font-medium ember-btn-secondary text-[#FFD0AE] whitespace-nowrap"
              >
                Add Custom
              </button>
            </div>

            {interests.filter((i) => !SUGGESTED_INTERESTS.includes(i)).length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {interests
                  .filter((i) => !SUGGESTED_INTERESTS.includes(i))
                  .map((custom) => (
                    <button
                      key={custom}
                      type="button"
                      onClick={() => toggleInterestTag(custom)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium bg-[#FF743D]/15 border border-[#FF743D]/55 text-[#FFF1E8]"
                    >
                      <span>{custom}</span>
                      <X className="h-3 w-3 text-[#FF965F]" />
                    </button>
                  ))}
              </div>
            )}

            {errors.interests && (
              <p className="mt-1.5 text-xs text-[#FF965F]">{errors.interests}</p>
            )}
          </div>

          {/* Career Goal */}
          <div>
            <label
              htmlFor="career-goal"
              className="block text-sm font-medium text-[#FFD0AE] mb-1.5"
            >
              Career Goal
            </label>
            <textarea
              id="career-goal"
              rows={3}
              value={careerGoal}
              onChange={(e) => {
                const nextGoal = e.target.value;
                setCareerGoal(nextGoal);
                if (!targetManuallyEdited) {
                  setTargetCareer(nextGoal);
                }
                if (errors.careerGoal) {
                  setErrors((p) => ({ ...p, careerGoal: "" }));
                }
              }}
              placeholder="What do you want to work toward this year or by graduation?"
              className="w-full px-3.5 py-2.5 rounded-xl ember-input text-sm"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {GOAL_EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => {
                    setCareerGoal(ex);
                    if (!targetManuallyEdited) {
                      setTargetCareer(ex);
                    }
                    setErrors((p) => ({ ...p, careerGoal: "" }));
                  }}
                  className="text-left text-xs text-[#B9A69B] hover:text-[#FFD0AE] underline decoration-[#3B302B] underline-offset-2 transition-colors"
                >
                  Use: “{ex.slice(0, 44)}...”
                </button>
              ))}
            </div>
            {errors.careerGoal && (
              <p className="mt-1.5 text-xs text-[#FF965F]">{errors.careerGoal}</p>
            )}
          </div>

          {isEditing && (
            <div>
              <label
                htmlFor="target-career-input"
                className="block text-sm font-medium text-[#FFD0AE] mb-1.5"
              >
                Active Target Career
              </label>
              <input
                id="target-career-input"
                type="text"
                value={targetCareer}
                onChange={(e) => {
                  setTargetCareer(e.target.value);
                  setTargetManuallyEdited(true);
                }}
                placeholder="e.g. Full-Stack Software Engineer"
                className="w-full px-3.5 py-2.5 rounded-xl ember-input text-sm"
              />
              <p className="mt-1.5 text-xs text-[#B9A69B]">
                Saving profile updates will synchronize Career Discovery recommendations, Skill Gap, Roadmap, and Projects for this target role while preserving your completed progress.
              </p>
            </div>
          )}

          <div className="pt-4 flex flex-wrap items-center justify-end gap-3 border-t border-[#3B302B]">
            {isEditing && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 rounded-lg text-sm font-medium ember-btn-secondary"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold ember-btn-primary whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FFF1E8]"
            >
              <span>{isEditing ? "Save Profile" : "Launch Workspace"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
