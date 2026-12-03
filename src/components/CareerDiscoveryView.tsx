import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Compass,
  RefreshCw,
  RotateCcw,
  XCircle,
} from "lucide-react";
import type {
  CareerPathRecommendation,
  DiscoveryAssessment,
  SectionId,
  StudentProfile,
} from "../types/pathora";
import {
  APTITUDE_QUESTIONS,
  INTEREST_QUIZ_QUESTIONS,
  scoreDiscoveryAssessment,
} from "../data/demoEngine";
import { discoverCareers } from "../services/aiClient";

interface CareerDiscoveryViewProps {
  profile: StudentProfile;
  assessment: DiscoveryAssessment | null;
  recommendations: CareerPathRecommendation[];
  useDemoMode: boolean;
  isStale?: boolean;
  isSyncing?: boolean;
  onReassessCareer?: () => void;
  onSaveAssessment: (assessment: DiscoveryAssessment) => void;
  onSaveRecommendations: (items: CareerPathRecommendation[]) => void;
  onSetTargetCareer: (title: string) => void;
  onEnableDemoMode: () => void;
  onNavigate: (section: SectionId) => void;
}

export function CareerDiscoveryView({
  profile,
  assessment,
  recommendations,
  useDemoMode,
  isStale = false,
  isSyncing = false,
  onReassessCareer,
  onSaveAssessment,
  onSaveRecommendations,
  onSetTargetCareer,
  onEnableDemoMode,
  onNavigate,
}: CareerDiscoveryViewProps) {
  const [activeTab, setActiveTab] = useState<"paths" | "quiz" | "aptitude">(
    "paths"
  );
  const [interestAnswers, setInterestAnswers] = useState<Record<string, string>>(
    assessment?.interestAnswers ?? {}
  );
  const [aptitudeAnswers, setAptitudeAnswers] = useState<Record<string, string>>(
    assessment?.aptitudeAnswers ?? {}
  );
  const [quizError, setQuizError] = useState<string | null>(null);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [showAptitudeAnswers, setShowAptitudeAnswers] = useState(
    Boolean(assessment)
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sourceMode, setSourceMode] = useState<"live" | "demo">(
    useDemoMode ? "demo" : "live"
  );
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [showProfileSnapshot, setShowProfileSnapshot] = useState(false);
  const [expandedCareerIds, setExpandedCareerIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!assessment) return;
    setInterestAnswers(assessment.interestAnswers ?? {});
    setAptitudeAnswers(assessment.aptitudeAnswers ?? {});
    setShowAptitudeAnswers(true);
    setAttemptedSubmit(false);
    setQuizError(null);
  }, [assessment?.completedAt]);

  const answeredInterestCount = INTEREST_QUIZ_QUESTIONS.filter(
    (q) => Boolean(interestAnswers[q.id])
  ).length;
  const answeredAptitudeCount = APTITUDE_QUESTIONS.filter(
    (q) => Boolean(aptitudeAnswers[q.id])
  ).length;

  const isDemoRecommendations =
    useDemoMode ||
    sourceMode === "demo" ||
    (recommendations.length > 0 &&
      recommendations[0].id.startsWith("demo-career-"));

  const runDiscovery = async (
    forceDemo = useDemoMode,
    currentAssessment: DiscoveryAssessment | null = assessment
  ) => {
    setLoading(true);
    setError(null);
    setFallbackNotice(null);
    try {
      const result = await discoverCareers(
        profile,
        forceDemo,
        currentAssessment
      );
      onSaveRecommendations(result.data);
      setSourceMode(result.source);
      setFallbackNotice(
        !forceDemo && result.source === "demo" ? result.notice ?? null : null
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not generate career paths."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSelectInterest = (questionId: string, optionId: string) => {
    setInterestAnswers((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
    setQuizError(null);
  };

  const handleSelectAptitude = (questionId: string, optionId: string) => {
    setAptitudeAnswers((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
    setShowAptitudeAnswers(false);
    setQuizError(null);
  };

  const handleStartRetake = () => {
    setInterestAnswers({});
    setAptitudeAnswers({});
    setShowAptitudeAnswers(false);
    setAttemptedSubmit(false);
    setQuizError(null);
    setActiveTab("quiz");
  };

  const handleResetDraft = () => {
    setInterestAnswers({});
    setAptitudeAnswers({});
    setShowAptitudeAnswers(false);
    setAttemptedSubmit(false);
    setQuizError(null);
  };

  const handleSubmitAssessments = async () => {
    const missingInterests =
      answeredInterestCount < INTEREST_QUIZ_QUESTIONS.length;
    const missingAptitude =
      answeredAptitudeCount < APTITUDE_QUESTIONS.length;

    if (missingInterests || missingAptitude) {
      setAttemptedSubmit(true);
      setQuizError(
        `Please answer every question before scoring: Interest Quiz (${answeredInterestCount}/${INTEREST_QUIZ_QUESTIONS.length}) · Aptitude Check (${answeredAptitudeCount}/${APTITUDE_QUESTIONS.length}).`
      );
      return;
    }

    setAttemptedSubmit(false);
    setQuizError(null);
    const scored = scoreDiscoveryAssessment(
      interestAnswers,
      aptitudeAnswers,
      profile
    );
    onSaveAssessment(scored);
    setShowAptitudeAnswers(true);
    setActiveTab("paths");
    await runDiscovery(useDemoMode, scored);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FFF1E8]">
            Discover
          </h2>
          <p className="mt-1 text-sm text-[#B9A69B]">
            Explore top career matches from your profile, interest quiz, and aptitude check.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => {
            setActiveTab("paths");
            runDiscovery(useDemoMode, assessment);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold ember-btn-primary disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>
            {loading
              ? "Analyzing Profile..."
              : recommendations.length > 0
                ? "Refresh Recommendations"
                : "Discover Career Paths"}
          </span>
        </button>
      </div>

      {/* Assessment & Profile Summary Strip */}
      <div className="ember-card rounded-xl p-5 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <p className="text-xs text-[#B9A69B]">
              Discovery Assessment Status
            </p>
            {assessment ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#FFF1E8]">
                <span>
                  Work Style:{" "}
                  <span className="font-semibold text-[#FFD0AE]">
                    {assessment.dominantStyle}
                  </span>
                </span>
                <span className="text-[#56453E]">·</span>
                <span>
                  Aptitude:{" "}
                  <span className="font-mono font-semibold text-[#FF965F] tabular-nums">
                    {assessment.aptitudeScore}/{assessment.aptitudeTotal}
                  </span>
                </span>
                {assessment.secondaryStyle && (
                  <>
                    <span className="text-[#56453E]">·</span>
                    <span className="text-xs text-[#D8C7BE]">
                      Secondary: {assessment.secondaryStyle}
                    </span>
                  </>
                )}
              </div>
            ) : (
              <p className="text-sm text-[#D8C7BE]">
                Not completed yet — take the 2-minute Interest Quiz & Aptitude Assessment to personalize recommendations further.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {assessment && (
              <button
                type="button"
                onClick={handleStartRetake}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium ember-btn-secondary text-[#FFD0AE] whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#FF965F]" />
                <span>Retake Assessment</span>
              </button>
            )}

            <div className="flex flex-wrap items-center gap-1.5 p-1 ember-segment rounded-xl w-fit shrink-0">
              {(
                [
                  { id: "paths", label: "Recommended Paths" },
                  {
                    id: "quiz",
                    label: `Interest Quiz (${answeredInterestCount}/${INTEREST_QUIZ_QUESTIONS.length})`,
                  },
                  {
                    id: "aptitude",
                    label: `Aptitude Check (${answeredAptitudeCount}/${APTITUDE_QUESTIONS.length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap tabular-nums ${
                    activeTab === tab.id
                      ? "ember-tab-active"
                      : "border border-transparent text-[#B9A69B] hover:text-[#FFF1E8]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-[#3B302B] flex items-center justify-between gap-3">
          <p className="text-xs text-[#B9A69B] truncate">
            Active Goal: <span className="text-[#FFF1E8]">{profile.careerGoal}</span>
          </p>
          <button
            type="button"
            onClick={() => setShowProfileSnapshot((prev) => !prev)}
            className="text-xs font-medium text-[#FFD0AE] hover:text-[#FF743D] transition-colors whitespace-nowrap shrink-0"
          >
            {showProfileSnapshot ? "Hide Profile Context" : "View Profile Context"}
          </button>
        </div>

        {showProfileSnapshot && (
          <div className="pt-2 border-t border-[#3B302B] flex flex-wrap gap-x-6 gap-y-1 text-xs text-[#B9A69B]">
            <span>
              Skills:{" "}
              <span className="text-[#FFD0AE]">
                {profile.skills.length > 0
                  ? profile.skills.slice(0, 8).join(", ")
                  : "None added yet"}
              </span>
            </span>
            <span>
              Interests:{" "}
              <span className="text-[#E4D6CD]">
                {profile.interests.length > 0
                  ? profile.interests.slice(0, 5).join(", ")
                  : "General"}
              </span>
            </span>
          </div>
        )}
      </div>

      {quizError && (
        <div className="px-4 py-3 rounded-xl bg-[#211B19] border border-[#FF743D]/55 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#FFD0AE]">{quizError}</p>
          <div className="flex items-center gap-2 shrink-0">
            {answeredInterestCount < INTEREST_QUIZ_QUESTIONS.length &&
              activeTab !== "quiz" && (
                <button
                  type="button"
                  onClick={() => setActiveTab("quiz")}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium ember-btn-secondary text-[#FFD0AE]"
                >
                  Go to Interest Quiz
                </button>
              )}
            {answeredAptitudeCount < APTITUDE_QUESTIONS.length &&
              activeTab !== "aptitude" && (
                <button
                  type="button"
                  onClick={() => setActiveTab("aptitude")}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium ember-btn-secondary text-[#FFD0AE]"
                >
                  Go to Aptitude Check
                </button>
              )}
          </div>
        </div>
      )}

      {/* TAB 1: INTEREST QUIZ */}
      {activeTab === "quiz" && (
        <section className="ember-card rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#FFD0AE]">
                Interactive Interest Quiz
              </h3>
              <p className="mt-1 text-xs text-[#B9A69B]">
                Pick the option that feels most natural to you in each scenario.
              </p>
            </div>
            {(answeredInterestCount > 0 || answeredAptitudeCount > 0) && (
              <button
                type="button"
                onClick={handleResetDraft}
                className="px-3 py-1.5 rounded-lg text-xs font-medium ember-btn-secondary text-[#B9A69B]"
              >
                Clear Answers
              </button>
            )}
          </div>

          <div className="space-y-6">
            {INTEREST_QUIZ_QUESTIONS.map((q, qIdx) => {
              const isUnanswered = attemptedSubmit && !interestAnswers[q.id];
              return (
                <fieldset
                  key={q.id}
                  className={`space-y-2.5 rounded-xl border transition-colors ${
                    isUnanswered
                      ? "bg-[#29211E] border-[#FF743D]/60 p-4"
                      : "border-transparent p-0"
                  }`}
                >
                  <legend className="text-sm font-semibold text-[#FFF1E8]">
                    0{qIdx + 1}. {q.prompt}
                    {isUnanswered && (
                      <span className="ml-2 text-xs font-normal text-[#FFAA79]">
                        (Selection needed)
                      </span>
                    )}
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt) => {
                      const selected = interestAnswers[q.id] === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectInterest(q.id, opt.id)}
                          className={`text-left p-3.5 rounded-xl border text-xs leading-relaxed transition-all ${
                            selected
                              ? "bg-[#FF743D]/15 border-[#FF965F] text-[#FFF1E8]"
                              : "bg-[#171413] border-[#3B302B] text-[#D8C7BE] hover:border-[#56453E] hover:bg-[#29211E]/70"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#3B302B] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#B9A69B] tabular-nums">
              {answeredInterestCount} of {INTEREST_QUIZ_QUESTIONS.length} answered
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              {answeredInterestCount === INTEREST_QUIZ_QUESTIONS.length &&
                answeredAptitudeCount === APTITUDE_QUESTIONS.length && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleSubmitAssessments}
                    className="px-4 py-2 rounded-xl text-xs font-medium ember-btn-secondary text-[#FFD0AE] border-[#FF965F]/40"
                  >
                    Save & Update Paths
                  </button>
                )}
              <button
                type="button"
                onClick={() => setActiveTab("aptitude")}
                className="px-4 py-2 rounded-xl text-xs font-semibold ember-btn-primary"
              >
                Continue to Aptitude Check
              </button>
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: APTITUDE ASSESSMENT */}
      {activeTab === "aptitude" && (
        <section className="ember-card rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#FFD0AE]">
                Basic Aptitude Assessment
              </h3>
              <p className="mt-1 text-xs text-[#B9A69B]">
                Four practical reasoning checks across debugging, quantitative conversion, algorithms, and UX judgment.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {showAptitudeAnswers && assessment && (
                <span className="font-mono text-sm font-semibold text-[#FF965F] tabular-nums">
                  Score: {assessment.aptitudeScore}/{assessment.aptitudeTotal}
                </span>
              )}
              {(answeredInterestCount > 0 || answeredAptitudeCount > 0) && (
                <button
                  type="button"
                  onClick={handleResetDraft}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium ember-btn-secondary text-[#B9A69B]"
                >
                  Clear Answers
                </button>
              )}
            </div>
          </div>

          <div className="space-y-6">
            {APTITUDE_QUESTIONS.map((q, idx) => {
              const chosen = aptitudeAnswers[q.id];
              const isUnanswered = attemptedSubmit && !chosen;
              const answeredCorrectly = chosen === q.correctOptionId;
              return (
                <fieldset
                  key={q.id}
                  className={`p-4 rounded-xl bg-[#171413] border space-y-3 transition-colors ${
                    isUnanswered ? "border-[#FF743D]/65" : "border-[#3B302B]"
                  }`}
                >
                  <legend className="text-xs font-mono text-[#FFAA79]">
                    0{idx + 1} · {q.domain}
                    {showAptitudeAnswers && chosen && (
                      <span
                        className={`ml-2 font-sans font-medium ${
                          answeredCorrectly
                            ? "text-[#FFD0AE]"
                            : "text-[#B9A69B]"
                        }`}
                      >
                        · {answeredCorrectly ? "Correct" : "Needs review"}
                      </span>
                    )}
                    {isUnanswered && (
                      <span className="ml-2 font-sans font-normal text-[#FF965F]">
                        · Selection needed
                      </span>
                    )}
                  </legend>
                  <p className="text-sm font-medium text-[#FFF1E8] leading-relaxed">
                    {q.prompt}
                  </p>
                  <div className="space-y-2">
                    {q.options.map((opt) => {
                      const isPicked = chosen === opt.id;
                      const isCorrect = opt.id === q.correctOptionId;
                      const isWrongPick =
                        showAptitudeAnswers && isPicked && !isCorrect;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectAptitude(q.id, opt.id)}
                          className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs transition-all flex items-center justify-between gap-3 ${
                            isWrongPick
                              ? "bg-[#171413] border-[#FF743D]/60 text-[#FFF1E8]"
                              : isPicked
                                ? "bg-[#FF743D]/15 border-[#FF965F] text-[#FFF1E8]"
                                : "bg-[#211B19] border-[#3B302B] text-[#D8C7BE] hover:border-[#56453E] hover:bg-[#29211E]"
                          }`}
                        >
                          <span>{opt.label}</span>
                          {showAptitudeAnswers && isCorrect && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#FFAA79] shrink-0">
                              <CheckCircle2 className="h-4 w-4" />
                              <span>Correct answer</span>
                            </span>
                          )}
                          {isWrongPick && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#B9A69B] shrink-0">
                              <XCircle className="h-4 w-4 text-[#FF743D]" />
                              <span>Your pick</span>
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {showAptitudeAnswers && (
                    <p className="text-xs text-[#FFD0AE] pt-1">
                      Explanation: {q.explanation}
                    </p>
                  )}
                </fieldset>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#3B302B] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveTab("quiz")}
                className="px-4 py-2 rounded-xl text-xs font-medium ember-btn-secondary"
              >
                Back to Interest Quiz
              </button>
              <span className="text-xs text-[#B9A69B] tabular-nums">
                {answeredAptitudeCount} of {APTITUDE_QUESTIONS.length} answered
              </span>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleSubmitAssessments}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold ember-btn-primary disabled:opacity-60"
            >
              {loading
                ? "Scoring & Matching..."
                : "Score Assessment & Recommend Paths"}
            </button>
          </div>
        </section>
      )}

      {/* TAB 3: RECOMMENDED CAREER PATHS */}
      {activeTab === "paths" && (
        <div className="space-y-5">
          {isStale && recommendations.length > 0 && (
            <div className="ember-card rounded-2xl p-4 border-[#FF743D]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-[#FF965F] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[#FFD0AE]">
                    Recommendations need reassessment
                  </p>
                  <p className="mt-0.5 text-xs text-[#B9A69B]">
                    Your profile, skills, or discovery assessment changed since these career matches were generated.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={loading || isSyncing}
                  onClick={() => runDiscovery(useDemoMode, assessment)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ember-btn-primary disabled:opacity-60 whitespace-nowrap"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                  />
                  <span>Refresh Recommendations</span>
                </button>
                {onReassessCareer && (
                  <button
                    type="button"
                    disabled={loading || isSyncing}
                    onClick={onReassessCareer}
                    className="px-3.5 py-2 rounded-xl text-xs font-medium ember-btn-secondary disabled:opacity-60 whitespace-nowrap"
                  >
                    Reassess All Modules
                  </button>
                )}
              </div>
            </div>
          )}

          {(isDemoRecommendations || fallbackNotice) &&
            recommendations.length > 0 && (
              <div className="px-4 py-3 rounded-xl ember-notice text-xs">
                {fallbackNotice ??
                  `Demo Mode — Sample AI career recommendations grounded in your profile${
                    assessment ? ` and assessment (${assessment.dominantStyle})` : ""
                  }.`}
              </div>
            )}

          {error && (
            <div className="ember-card rounded-2xl p-4 border-[#FF743D]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
                <button
                  type="button"
                  onClick={() => runDiscovery(useDemoMode, assessment)}
                  className="px-3.5 py-2 rounded-xl text-xs font-medium ember-btn-secondary"
                >
                  Retry
                </button>
                {!useDemoMode && (
                  <button
                    type="button"
                    onClick={() => {
                      onEnableDemoMode();
                      runDiscovery(true, assessment);
                    }}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold ember-btn-primary"
                  >
                    Use Demo Mode
                  </button>
                )}
              </div>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((slot) => (
                <div
                  key={slot}
                  className="ember-card rounded-2xl p-6 space-y-4 animate-pulse"
                >
                  <div className="h-5 w-2/3 rounded bg-[#29211E]" />
                  <div className="h-16 w-full rounded bg-[#29211E]" />
                  <div className="h-24 w-full rounded bg-[#29211E]" />
                  <div className="h-10 w-full rounded bg-[#29211E]" />
                </div>
              ))}
            </div>
          ) : recommendations.length === 0 ? (
            <div className="ember-card rounded-2xl p-10 text-center space-y-4">
              <Compass className="h-8 w-8 text-[#FF965F] mx-auto" />
              <div className="max-w-md mx-auto">
                <h3 className="font-display text-lg font-semibold text-[#FFF1E8]">
                  Ready to discover your top 3 paths
                </h3>
                <p className="mt-1 text-sm text-[#B9A69B]">
                  Take the Interest Quiz and Aptitude Check or generate matches immediately from your saved profile.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab("quiz")}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium ember-btn-secondary text-[#FFD0AE]"
                >
                  Take Quiz First
                </button>
                <button
                  type="button"
                  onClick={() => runDiscovery(useDemoMode, assessment)}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold ember-btn-primary"
                >
                  Generate 3 Career Paths
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
              {recommendations.map((career, idx) => {
                const isSelected =
                  profile.targetCareer.toLowerCase() ===
                  career.title.toLowerCase();
                const isExpanded = Boolean(expandedCareerIds[career.id]);
                return (
                  <article
                    key={career.id}
                    className={`flex flex-col justify-between rounded-xl p-5 transition-colors ${
                      isSelected
                        ? "ember-card-hero"
                        : "ember-card hover:border-[#56453E]"
                    }`}
                  >
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs font-mono text-[#FFAA79] tabular-nums">
                          Path 0{idx + 1} ·{" "}
                          {isSelected ? "Active Target" : "Recommended"}
                        </p>
                        <h3 className="mt-1.5 font-display text-lg font-semibold text-[#FFF1E8]">
                          {career.title}
                        </h3>
                        <p className="mt-2 text-sm text-[#E4D6CD] leading-relaxed">
                          {career.matchSummary}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[#3B302B]">
                        <h4 className="text-xs font-medium text-[#B9A69B]">
                          Core Skills
                        </h4>
                        <p className="mt-1 text-xs text-[#FFF1E8] leading-relaxed">
                          {career.requiredSkills.join(" · ")}
                        </p>
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCareerIds((prev) => ({
                              ...prev,
                              [career.id]: !prev[career.id],
                            }))
                          }
                          aria-expanded={isExpanded}
                          className="text-xs font-medium text-[#FFD0AE] hover:text-[#FF743D] transition-colors"
                        >
                          {isExpanded
                            ? "Hide Role Details"
                            : "View Reasoning, Day-to-Day & Outlook"}
                        </button>

                        {isExpanded && (
                          <div className="mt-3 pt-3 border-t border-[#3B302B] space-y-3">
                            <div>
                              <h4 className="text-xs font-medium text-[#FFD0AE]">
                                Reasoning Behind Match
                              </h4>
                              <p className="mt-1 text-xs text-[#B9A69B] leading-relaxed">
                                {career.whyItSuitsYou}
                              </p>
                            </div>

                            <div>
                              <h4 className="text-xs font-medium text-[#FFD0AE]">
                                Day-to-Day Work
                              </h4>
                              <p className="mt-1 text-xs text-[#B9A69B] leading-relaxed">
                                {career.dayInLife}
                              </p>
                            </div>

                            <div>
                              <h4 className="text-xs font-medium text-[#FFD0AE]">
                                Entry Roles & Outlook
                              </h4>
                              <p className="mt-1 text-xs text-[#FFF1E8]">
                                {career.entryRoles.join(" · ")}
                              </p>
                              <p className="mt-1 text-xs text-[#B9A69B]">
                                {career.growthOutlook}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#3B302B] flex flex-col gap-2">
                      <button
                        type="button"
                        disabled={isSyncing}
                        onClick={() => onSetTargetCareer(career.title)}
                        className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60 ${
                          isSelected
                            ? "bg-[#171413] text-[#FFD0AE] border border-[#FF743D]/45"
                            : "ember-btn-primary"
                        }`}
                      >
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 text-[#FF743D]" />
                        )}
                        <span>
                          {isSelected
                            ? isSyncing
                              ? "Syncing Target Career..."
                              : "Selected Target Career"
                            : "Set as Target Career"}
                        </span>
                      </button>

                      {isSelected && (
                        <button
                          type="button"
                          onClick={() => onNavigate("skill-gap")}
                          className="w-full px-4 py-2 rounded-lg text-xs font-medium ember-btn-secondary"
                        >
                          Open Learn & Upskill
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
