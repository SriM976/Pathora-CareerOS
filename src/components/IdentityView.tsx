import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  FileText,
  MessageSquare,
  RefreshCw,
  UserCheck,
} from "lucide-react";
import type {
  InterviewFeedback,
  PortfolioProject,
  ProfessionalIdentityDraft,
  ResumeData,
  StudentProfile,
} from "../types/pathora";
import { getSampleInterviewQuestions } from "../data/demoEngine";
import {
  evaluateInterviewAnswer,
  generateIdentityCopy,
} from "../services/aiClient";

interface IdentityViewProps {
  profile: StudentProfile;
  projects: PortfolioProject[];
  draft: ProfessionalIdentityDraft | null;
  resumeData: ResumeData | null;
  interviewHistory: InterviewFeedback[];
  useDemoMode: boolean;
  isDraftOutdated?: boolean;
  recordedTarget?: string;
  onSaveDraft: (draft: ProfessionalIdentityDraft) => void;
  onSaveResumeData: (data: ResumeData) => void;
  onAddInterviewFeedback: (fb: InterviewFeedback) => void;
  onEnableDemoMode: () => void;
}

const TONES: Array<"Concise" | "Technical" | "Story-Driven"> = [
  "Concise",
  "Technical",
  "Story-Driven",
];

export function IdentityView({
  profile,
  projects,
  draft,
  resumeData,
  interviewHistory,
  useDemoMode,
  isDraftOutdated = false,
  recordedTarget,
  onSaveDraft,
  onSaveResumeData,
  onAddInterviewFeedback,
  onEnableDemoMode,
}: IdentityViewProps) {
  const [activeTab, setActiveTab] = useState<
    "linkedin" | "resume" | "interview"
  >("linkedin");
  const [tone, setTone] = useState<"Concise" | "Technical" | "Story-Driven">(
    draft?.tone ?? "Concise"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sourceMode, setSourceMode] = useState<"live" | "demo">(
    useDemoMode ? "demo" : "live"
  );
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [interviewNotice, setInterviewNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const targetCareer = profile.targetCareer || profile.careerGoal;
  const prioritizedProjects = [
    ...projects.filter((p) => p.status !== "Suggested"),
    ...projects.filter((p) => p.status === "Suggested"),
  ].slice(0, 3);

  const currentResume: ResumeData = resumeData ?? {
    fullName: profile.name,
    email: "student@university.edu",
    location: "",
    links: "github.com/username · linkedin.com/in/username",
    summary:
      draft?.elevatorPitch ??
      `${profile.educationYear} ${profile.branch} student preparing for ${targetCareer} roles.`,
    educationLine: `${profile.branch} — ${profile.educationYear}`,
    coursework: profile.interests.join(", "),
    experienceNotes: "",
  };

  // Mock Interview state
  const questions = getSampleInterviewQuestions(targetCareer);
  const [selectedQuestionId, setSelectedQuestionId] = useState(questions[0].id);
  const [answerText, setAnswerText] = useState("");
  const [evalLoading, setEvalLoading] = useState(false);

  useEffect(() => {
    if (!questions.some((q) => q.id === selectedQuestionId)) {
      setSelectedQuestionId(questions[0].id);
    }
  }, [targetCareer]);

  const activeQuestion =
    questions.find((q) => q.id === selectedQuestionId) ?? questions[0];

  const handleGenerate = async (
    selectedTone = tone,
    forceDemo = useDemoMode
  ) => {
    setLoading(true);
    setError(null);
    setFallbackNotice(null);
    try {
      const result = await generateIdentityCopy(
        profile,
        prioritizedProjects,
        selectedTone,
        forceDemo
      );
      onSaveDraft(result.data);
      setSourceMode(result.source);
      setFallbackNotice(
        !forceDemo && result.source === "demo" ? result.notice ?? null : null
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not generate professional identity copy."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const buildPlainTextResume = () => {
    const projectLines = (
      draft?.projectDescriptions.length
        ? draft.projectDescriptions.map((p) => ({
            title: p.title,
            bullets: p.resumeBullets,
          }))
        : prioritizedProjects.map((p) => ({
            title: p.title,
            bullets: [p.summary, ...p.deliverables.slice(0, 2)],
          }))
    )
      .map(
        (p) => `${p.title}\n${p.bullets.map((b) => `  - ${b}`).join("\n")}`
      )
      .join("\n\n");

    return [
      currentResume.fullName.toUpperCase(),
      [currentResume.email, currentResume.location, currentResume.links]
        .filter(Boolean)
        .join(" | "),
      "",
      "SUMMARY",
      currentResume.summary,
      "",
      "EDUCATION",
      currentResume.educationLine,
      currentResume.coursework
        ? `Focus Areas: ${currentResume.coursework}`
        : "",
      "",
      "SKILLS",
      profile.skills.join(", "),
      "",
      "PROJECTS",
      projectLines,
      currentResume.experienceNotes
        ? `\nEXPERIENCE & ACTIVITIES\n${currentResume.experienceNotes}`
        : "",
    ]
      .filter((line) => line !== undefined)
      .join("\n");
  };

  const handleEvaluateAnswer = async (
    e: React.FormEvent,
    forceDemo = useDemoMode
  ) => {
    e.preventDefault();
    if (answerText.trim().length < 10) return;
    setEvalLoading(true);
    setError(null);
    setInterviewNotice(null);
    try {
      const res = await evaluateInterviewAnswer(
        profile,
        activeQuestion.question,
        answerText.trim(),
        forceDemo
      );
      onAddInterviewFeedback(res.data);
      setInterviewNotice(
        !forceDemo && res.source === "demo" ? res.notice ?? null : null
      );
      setAnswerText("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not evaluate answer."
      );
    } finally {
      setEvalLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FFF1E8]">
            Professional Identity
          </h2>
          <p className="mt-1 text-sm text-[#B9A69B]">
            Build your resume, craft LinkedIn headlines & About copy, and practice mock interviews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 ember-segment rounded-lg w-fit">
          {(
            [
              { id: "linkedin", label: "LinkedIn & Bio", icon: UserCheck },
              { id: "resume", label: "Resume Builder", icon: FileText },
              { id: "interview", label: "Mock Interview", icon: MessageSquare },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap border ${
                  activeTab === tab.id
                    ? "ember-tab-active"
                    : "border-transparent text-[#B9A69B] hover:text-[#FFF1E8]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="ember-card rounded-xl p-4 border-[#FF743D]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-[#FF743D] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#FFF1E8]">
                Unable to reach live AI right now
              </p>
              <p className="mt-0.5 text-xs text-[#B9A69B]">{error}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!useDemoMode && (
              <button
                type="button"
                onClick={() => onEnableDemoMode()}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold ember-btn-primary"
              >
                Switch to Demo Mode
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: LINKEDIN HEADLINE, BIO & PROJECT COPY */}
      {activeTab === "linkedin" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 ember-segment rounded-lg">
              {TONES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTone(t)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap border ${
                    tone === t
                      ? "ember-tab-active"
                      : "border-transparent text-[#B9A69B] hover:text-[#FFF1E8]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => handleGenerate(tone, useDemoMode)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold ember-btn-primary disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>
                {loading
                  ? "Writing..."
                  : draft
                    ? "Regenerate Copy"
                    : "Generate Bio & Headlines"}
              </span>
            </button>
          </div>

          {isDraftOutdated && draft && (
            <div className="ember-card rounded-xl p-4 border-[#FF743D]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-4 w-4 text-[#FF965F] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[#FFD0AE]">
                    LinkedIn & Bio copy may be outdated
                  </p>
                  <p className="mt-0.5 text-xs text-[#B9A69B]">
                    Your profile, skills, or target career changed since this copy was generated
                    {recordedTarget ? ` (for ${recordedTarget})` : ""}. Regenerate to align with {targetCareer}.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleGenerate(tone, useDemoMode)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold ember-btn-primary disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
                <span>Regenerate Copy</span>
              </button>
            </div>
          )}

          {(useDemoMode || sourceMode === "demo" || fallbackNotice) && draft && (
            <div className="px-4 py-2.5 rounded-xl ember-notice text-xs">
              {fallbackNotice ??
                "Demo Mode — Sample LinkedIn headline, About bio, and project bullets tailored to your saved profile."}
            </div>
          )}

          {loading ? (
            <div className="space-y-4">
              <div className="h-36 ember-card rounded-xl animate-pulse" />
              <div className="h-52 ember-card rounded-xl animate-pulse" />
            </div>
          ) : !draft ? (
            <div className="ember-card rounded-xl p-8 text-center space-y-4">
              <UserCheck className="h-7 w-7 text-[#FF743D] mx-auto" />
              <div>
                <h3 className="font-display text-lg font-semibold text-[#FFF1E8]">
                  Craft your LinkedIn headline, About bio & project bullets
                </h3>
                <p className="mt-1 text-sm text-[#B9A69B]">
                  Pick a tone above and generate copy grounded in your profile and projects.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleGenerate(tone, useDemoMode)}
                className="px-5 py-2.5 rounded-lg text-sm font-semibold ember-btn-primary"
              >
                Generate Identity Draft
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-6 space-y-4">
                <section className="ember-card rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display text-base font-semibold text-[#FFD0AE]">
                      LinkedIn Headline
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleCopy("headline", draft.headline)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs text-[#FFD0AE] ember-btn-secondary"
                    >
                      {copiedKey === "headline" ? (
                        <Check className="h-3.5 w-3.5 text-[#FF743D]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedKey === "headline" ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={draft.headline}
                    onChange={(e) =>
                      onSaveDraft({ ...draft, headline: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg text-sm ember-input"
                  />
                </section>

                <section className="ember-card rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display text-base font-semibold text-[#FFD0AE]">
                      Elevator Pitch
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleCopy("pitch", draft.elevatorPitch)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs text-[#FFD0AE] ember-btn-secondary"
                    >
                      {copiedKey === "pitch" ? (
                        <Check className="h-3.5 w-3.5 text-[#FF743D]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedKey === "pitch" ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={draft.elevatorPitch}
                    onChange={(e) =>
                      onSaveDraft({ ...draft, elevatorPitch: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg text-sm leading-relaxed ember-input"
                  />
                </section>

                <section className="ember-card rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display text-base font-semibold text-[#FFD0AE]">
                      LinkedIn About Section
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleCopy("about", draft.linkedInAbout)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs text-[#FFD0AE] ember-btn-secondary"
                    >
                      {copiedKey === "about" ? (
                        <Check className="h-3.5 w-3.5 text-[#FF743D]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedKey === "about" ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                  <textarea
                    rows={6}
                    value={draft.linkedInAbout}
                    onChange={(e) =>
                      onSaveDraft({ ...draft, linkedInAbout: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg text-sm leading-relaxed ember-input"
                  />
                </section>
              </div>

              <div className="lg:col-span-6">
                <section className="ember-card rounded-xl p-5 space-y-4">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#FFD0AE]">
                      Project Descriptions & Bullets
                    </h3>
                    <p className="mt-1 text-xs text-[#B9A69B]">
                      Tailored from your Build & Showcase projects.
                    </p>
                  </div>
                  <div className="divide-y divide-[#3B302B] space-y-5">
                    {draft.projectDescriptions.map((proj, idx) => {
                      const fullCopyText = `${proj.title}\n${proj.readmeSummary}\n${proj.resumeBullets
                        .map((b) => `• ${b}`)
                        .join("\n")}`;
                      return (
                        <div
                          key={`${proj.title}-${idx}`}
                          className="pt-5 first:pt-0 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <h4 className="font-display text-sm font-semibold text-[#FFF1E8]">
                              {proj.title}
                            </h4>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(`proj-${idx}`, fullCopyText)
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs text-[#FFD0AE] ember-btn-secondary shrink-0"
                            >
                              {copiedKey === `proj-${idx}` ? (
                                <Check className="h-3.5 w-3.5 text-[#FF743D]" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {copiedKey === `proj-${idx}` ? "Copied" : "Copy"}
                              </span>
                            </button>
                          </div>
                          <p className="text-xs text-[#E4D6CD] leading-relaxed">
                            {proj.readmeSummary}
                          </p>
                          <ul className="space-y-1.5 list-disc list-inside text-xs text-[#B9A69B] leading-relaxed">
                            {proj.resumeBullets.map((b, bIdx) => (
                              <li key={bIdx}>{b}</li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: AI-ASSISTED RESUME BUILDER */}
      {activeTab === "resume" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-6 ember-card rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-[#FFD0AE]">
                  Resume Fields
                </h3>
                <p className="mt-0.5 text-xs text-[#B9A69B]">
                  Auto-synced with your saved skills and projects.
                </p>
              </div>
              {draft?.elevatorPitch && (
                <button
                  type="button"
                  onClick={() =>
                    onSaveResumeData({
                      ...currentResume,
                      summary: draft.elevatorPitch,
                    })
                  }
                  className="px-3 py-1.5 rounded-lg text-xs font-medium ember-btn-secondary text-[#FFD0AE]"
                >
                  Use AI Bio as Summary
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#B9A69B] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={currentResume.fullName}
                  onChange={(e) =>
                    onSaveResumeData({
                      ...currentResume,
                      fullName: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg text-xs ember-input"
                />
              </div>
              <div>
                <label className="block text-xs text-[#B9A69B] mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={currentResume.email}
                  onChange={(e) =>
                    onSaveResumeData({
                      ...currentResume,
                      email: e.target.value,
                    })
                  }
                  placeholder="you@university.edu"
                  className="w-full px-3 py-2 rounded-lg text-xs ember-input"
                />
              </div>
              <div>
                <label className="block text-xs text-[#B9A69B] mb-1">
                  Location
                </label>
                <input
                  type="text"
                  value={currentResume.location}
                  onChange={(e) =>
                    onSaveResumeData({
                      ...currentResume,
                      location: e.target.value,
                    })
                  }
                  placeholder="City, Country"
                  className="w-full px-3 py-2 rounded-lg text-xs ember-input"
                />
              </div>
              <div>
                <label className="block text-xs text-[#B9A69B] mb-1">
                  Links (GitHub / LinkedIn)
                </label>
                <input
                  type="text"
                  value={currentResume.links}
                  onChange={(e) =>
                    onSaveResumeData({
                      ...currentResume,
                      links: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg text-xs ember-input"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#B9A69B] mb-1">
                Professional Summary
              </label>
              <textarea
                rows={3}
                value={currentResume.summary}
                onChange={(e) =>
                  onSaveResumeData({
                    ...currentResume,
                    summary: e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-lg text-xs leading-relaxed ember-input"
              />
            </div>

            <div>
              <label className="block text-xs text-[#B9A69B] mb-1">
                Education
              </label>
              <input
                type="text"
                value={currentResume.educationLine}
                onChange={(e) =>
                  onSaveResumeData({
                    ...currentResume,
                    educationLine: e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-lg text-xs ember-input"
              />
            </div>

            <div>
              <label className="block text-xs text-[#B9A69B] mb-1">
                Relevant Coursework / Focus Areas
              </label>
              <input
                type="text"
                value={currentResume.coursework}
                onChange={(e) =>
                  onSaveResumeData({
                    ...currentResume,
                    coursework: e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-lg text-xs ember-input"
              />
            </div>

            <div>
              <label className="block text-xs text-[#B9A69B] mb-1">
                Campus Experience / Clubs / Leadership (Optional)
              </label>
              <textarea
                rows={3}
                value={currentResume.experienceNotes}
                onChange={(e) =>
                  onSaveResumeData({
                    ...currentResume,
                    experienceNotes: e.target.value,
                  })
                }
                placeholder="e.g. Teaching Assistant, Robotics Club Lead, Hackathon Finalist..."
                className="w-full px-3 py-2 rounded-lg text-xs leading-relaxed ember-input"
              />
            </div>
          </section>

          <section className="lg:col-span-6 ember-well rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#3B302B]">
              <h3 className="font-display text-base font-semibold text-[#FFD0AE]">
                Formatted Resume Preview
              </h3>
              <button
                type="button"
                onClick={() =>
                  handleCopy("full-resume", buildPlainTextResume())
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ember-btn-primary"
              >
                {copiedKey === "full-resume" ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>
                  {copiedKey === "full-resume"
                    ? "Copied Resume Text"
                    : "Copy Plain-Text Resume"}
                </span>
              </button>
            </div>

            <div className="space-y-4 text-xs text-[#E4D6CD] leading-relaxed">
              <div>
                <p className="font-display text-lg font-bold text-[#FFF1E8]">
                  {currentResume.fullName}
                </p>
                <p className="text-[#B9A69B]">
                  {[
                    currentResume.email,
                    currentResume.location,
                    currentResume.links,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>

              <div>
                <p className="font-mono text-[11px] text-[#FFAA79] mb-1">
                  SUMMARY
                </p>
                <p>{currentResume.summary}</p>
              </div>

              <div>
                <p className="font-mono text-[11px] text-[#FFAA79] mb-1">
                  EDUCATION
                </p>
                <p className="font-medium text-[#FFF1E8]">
                  {currentResume.educationLine}
                </p>
                {currentResume.coursework && (
                  <p className="text-[#B9A69B]">
                    Focus: {currentResume.coursework}
                  </p>
                )}
              </div>

              <div>
                <p className="font-mono text-[11px] text-[#FFAA79] mb-1">
                  SKILLS
                </p>
                <p>{profile.skills.join(" · ")}</p>
              </div>

              <div>
                <p className="font-mono text-[11px] text-[#FFAA79] mb-1.5">
                  PROJECTS
                </p>
                <div className="space-y-3">
                  {(draft?.projectDescriptions.length
                    ? draft.projectDescriptions.map((p) => ({
                        title: p.title,
                        bullets: p.resumeBullets,
                      }))
                    : prioritizedProjects.map((p) => ({
                        title: p.title,
                        bullets: [p.summary, ...p.deliverables.slice(0, 2)],
                      }))
                  ).map((p) => (
                    <div key={p.title}>
                      <p className="font-semibold text-[#FFF1E8]">{p.title}</p>
                      <ul className="mt-1 list-disc list-inside space-y-0.5 text-[#B9A69B]">
                        {p.bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              {currentResume.experienceNotes && (
                <div>
                  <p className="font-mono text-[11px] text-[#FFAA79] mb-1">
                    EXPERIENCE & ACTIVITIES
                  </p>
                  <p className="whitespace-pre-wrap">
                    {currentResume.experienceNotes}
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: MOCK INTERVIEW PRACTICE */}
      {activeTab === "interview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-6 ember-card rounded-xl p-5 space-y-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#FFD0AE]">
                Mock Interview Practice
              </h3>
              <p className="mt-0.5 text-xs text-[#B9A69B]">
                Select a sample prompt for {targetCareer}, draft your response, and get structured feedback.
              </p>
            </div>

            <div className="space-y-2">
              {questions.map((q) => {
                const active = q.id === selectedQuestionId;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setSelectedQuestionId(q.id)}
                    className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                      active
                        ? "ember-nav-active text-[#FFF1E8]"
                        : "bg-[#171413] border-[#3B302B] text-[#E4D6CD] hover:border-[#56453E]"
                    }`}
                  >
                    <p className="text-[11px] font-mono text-[#FFAA79]">
                      {q.category}
                    </p>
                    <p className="mt-1 text-xs font-medium leading-relaxed">
                      {q.question}
                    </p>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => handleEvaluateAnswer(e, useDemoMode)}
              className="space-y-3 pt-3 border-t border-[#3B302B]"
            >
              <p className="text-xs text-[#FFD0AE]">
                Tip: {activeQuestion.focusTip}
              </p>
              <textarea
                rows={5}
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                placeholder="Write how you would answer this in an interview (at least a few sentences)..."
                className="w-full px-3.5 py-2.5 rounded-lg text-sm ember-input"
              />
              <button
                type="submit"
                disabled={evalLoading || answerText.trim().length < 10}
                className="px-4 py-2 rounded-lg text-xs font-semibold ember-btn-primary disabled:opacity-50"
              >
                {evalLoading ? "Evaluating Answer..." : "Get Interview Feedback"}
              </button>
            </form>
          </section>

          <section className="lg:col-span-6 ember-card rounded-xl p-5 space-y-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#FFD0AE]">
                Feedback History ({interviewHistory.length})
              </h3>
              <p className="mt-0.5 text-xs text-[#B9A69B]">
                Strengths, gaps, and stronger sample phrasing from your practice runs.
              </p>
            </div>

            {interviewNotice && (
              <div className="px-3.5 py-2.5 rounded-xl ember-notice text-xs">
                {interviewNotice}
              </div>
            )}

            {interviewHistory.length === 0 ? (
              <div className="p-8 rounded-xl ember-well text-center text-xs text-[#B9A69B]">
                Submit an answer on the left to receive structured mock interview feedback.
              </div>
            ) : (
              <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                {interviewHistory.map((item, idx) => (
                  <article
                    key={`${item.createdAt}-${idx}`}
                    className="p-4 rounded-lg bg-[#171413] border border-[#3B302B] space-y-3"
                  >
                    <p className="text-[11px] font-mono text-[#FFAA79]">
                      {item.mode === "demo"
                        ? "Demo Feedback"
                        : "Live AI Feedback"}
                    </p>
                    <p className="text-xs font-semibold text-[#FFF1E8]">
                      Q: {item.question}
                    </p>
                    <div>
                      <p className="text-xs font-semibold text-[#FFD0AE]">
                        Strengths
                      </p>
                      <ul className="mt-1 list-disc list-inside text-xs text-[#E4D6CD] space-y-1">
                        {item.strengths.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#FFAA79]">
                        How to Strengthen
                      </p>
                      <ul className="mt-1 list-disc list-inside text-xs text-[#B9A69B] space-y-1">
                        {item.improvements.map((im, i) => (
                          <li key={i}>{im}</li>
                        ))}
                      </ul>
                    </div>
                    {item.sampleUpgrade && (
                      <div className="pt-2 border-t border-[#3B302B]">
                        <p className="text-xs font-semibold text-[#FFD0AE]">
                          Sample Stronger Phrasing
                        </p>
                        <p className="mt-1 text-xs text-[#E4D6CD] leading-relaxed">
                          {item.sampleUpgrade}
                        </p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
