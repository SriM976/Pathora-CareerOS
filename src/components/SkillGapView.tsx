import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Circle,
  Code2,
  Layers,
  Plus,
  RefreshCw,
} from "lucide-react";
import type {
  LearningPlanBundle,
  SectionId,
  SkillGapReport,
  StudentProfile,
} from "../types/pathora";
import { calculateSkillReadiness } from "../data/demoEngine";
import {
  analyzeSkillGap,
  generateLearningPlan,
  makeStableChallengeId,
} from "../services/aiClient";

interface SkillGapViewProps {
  profile: StudentProfile;
  report: SkillGapReport | null;
  learningPlan: LearningPlanBundle | null;
  completedDailyKeys: string[];
  completedChallengeIds: string[];
  useDemoMode: boolean;
  isSkillGapStale?: boolean;
  isLearningPlanStale?: boolean;
  isSyncing?: boolean;
  onReassessCareer?: () => void;
  onSaveReport: (report: SkillGapReport) => void;
  onSaveLearningPlan: (bundle: LearningPlanBundle) => void;
  onToggleDailyLearning: (dayKey: string) => void;
  onToggleChallengeComplete: (challengeId: string) => void;
  onSetTargetCareer: (career: string) => void;
  onSyncDependentModules?: (payload: {
    targetCareer: string;
    skillGapReport: SkillGapReport;
    learningPlan: LearningPlanBundle;
    forceDemoMode: boolean;
  }) => Promise<void>;
  onClearGlobalSyncBanner?: () => void;
  onMarkSkillLearned: (skill: string) => void;
  onEnableDemoMode: () => void;
  onNavigate: (section: SectionId) => void;
}

const PRESET_ROLES = [
  "Full-Stack Software Engineer",
  "AI / Machine Learning Engineer",
  "Product Designer (UI/UX)",
  "Data Analyst & Business Intelligence",
  "Product Manager (APM)",
  "Cloud & Cybersecurity Engineer",
];

export function SkillGapView({
  profile,
  report,
  learningPlan,
  completedDailyKeys,
  completedChallengeIds,
  useDemoMode,
  isSkillGapStale = false,
  isLearningPlanStale = false,
  isSyncing = false,
  onReassessCareer,
  onSaveReport,
  onSaveLearningPlan,
  onToggleDailyLearning,
  onToggleChallengeComplete,
  onSetTargetCareer,
  onSyncDependentModules,
  onClearGlobalSyncBanner,
  onMarkSkillLearned,
  onEnableDemoMode,
  onNavigate,
}: SkillGapViewProps) {
  const activeTarget = profile.targetCareer || profile.careerGoal;
  const [selectedRole, setSelectedRole] = useState(
    activeTarget || report?.targetCareer || PRESET_ROLES[0]
  );
  const [activeTab, setActiveTab] = useState<
    "gaps" | "daily-plan" | "resources" | "challenges"
  >("gaps");
  const [loading, setLoading] = useState(false);
  const [planLoading, setPlanLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sourceMode, setSourceMode] = useState<"live" | "demo">(
    useDemoMode ? "demo" : "live"
  );
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [openHintId, setOpenHintId] = useState<string | null>(null);
  const analysisRunIdRef = useRef(0);

  useEffect(() => {
    if (profile.targetCareer) {
      setSelectedRole(profile.targetCareer);
    }
  }, [profile.targetCareer]);

  const runAnalysis = async (
    roleToAnalyze = selectedRole,
    forceDemo = useDemoMode
  ) => {
    const cleanRole = roleToAnalyze.trim();
    if (!cleanRole) return;
    const currentRunId = ++analysisRunIdRef.current;
    const profileForRole: StudentProfile = {
      ...profile,
      targetCareer: cleanRole,
    };

    setLoading(true);
    setError(null);
    setFallbackNotice(null);
    onClearGlobalSyncBanner?.();
    onSetTargetCareer(cleanRole);

    try {
      const result = await analyzeSkillGap(profileForRole, cleanRole, forceDemo);
      if (analysisRunIdRef.current !== currentRunId) return;
      onSaveReport(result.data);

      const missingNames = result.data.missingSkills.map((m) => m.name);
      const priorChallenges =
        learningPlan &&
        learningPlan.targetCareer.trim().toLowerCase() ===
          cleanRole.toLowerCase()
          ? learningPlan.challenges
          : undefined;
      const planRes = await generateLearningPlan(
        profileForRole,
        cleanRole,
        missingNames,
        forceDemo,
        priorChallenges
      );
      if (analysisRunIdRef.current !== currentRunId) return;
      onSaveLearningPlan(planRes.data);

      const usedDemo = result.source === "demo" || planRes.source === "demo";
      setSourceMode(usedDemo ? "demo" : "live");
      setFallbackNotice(
        !forceDemo && result.source === "demo"
          ? result.notice ?? null
          : !forceDemo && planRes.source === "demo"
            ? planRes.notice ?? null
            : null
      );

      if (onSyncDependentModules) {
        await onSyncDependentModules({
          targetCareer: cleanRole,
          skillGapReport: result.data,
          learningPlan: planRes.data,
          forceDemoMode: forceDemo,
        });
      }
    } catch (err) {
      if (analysisRunIdRef.current !== currentRunId) return;
      setError(
        err instanceof Error ? err.message : "Could not run learning analysis."
      );
    } finally {
      if (analysisRunIdRef.current === currentRunId) {
        setLoading(false);
      }
    }
  };

  const refreshLearningBundle = async (forceDemo = useDemoMode) => {
    setPlanLoading(true);
    setError(null);
    setFallbackNotice(null);
    onClearGlobalSyncBanner?.();
    try {
      const missingNames = report?.missingSkills.map((m) => m.name) ?? [];
      const priorChallenges =
        learningPlan &&
        learningPlan.targetCareer.trim().toLowerCase() ===
          selectedRole.trim().toLowerCase()
          ? learningPlan.challenges
          : undefined;
      const planRes = await generateLearningPlan(
        profile,
        selectedRole,
        missingNames,
        forceDemo,
        priorChallenges
      );
      onSaveLearningPlan(planRes.data);
      setSourceMode(planRes.source);
      setFallbackNotice(
        !forceDemo && planRes.source === "demo" ? planRes.notice ?? null : null
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not generate learning plan."
      );
    } finally {
      setPlanLoading(false);
    }
  };

  const readiness = calculateSkillReadiness(
    report,
    activeTarget,
    isSkillGapStale
  );
  const isReportOutdated = Boolean(report && readiness.isOutdated);
  const isPlanOutdated = Boolean(
    learningPlan &&
      (isLearningPlanStale ||
        learningPlan.targetCareer.trim().toLowerCase() !==
          activeTarget.trim().toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FFF1E8]">
            Learn & Upskill
          </h2>
          <p className="mt-1 text-sm text-[#B9A69B]">
            Check skill gaps, follow daily study blocks, explore resources, and solve role challenges.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runAnalysis(selectedRole, useDemoMode);
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            list="pathora-role-presets"
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            placeholder="Target career role..."
            aria-label="Target career role"
            className="w-full sm:w-64 px-3 py-2 rounded-lg ember-input text-xs"
          />
          <datalist id="pathora-role-presets">
            {PRESET_ROLES.map((role) => (
              <option key={role} value={role} />
            ))}
          </datalist>

          <button
            type="submit"
            disabled={loading || !selectedRole.trim()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold ember-btn-primary disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>{loading ? "Updating..." : "Analyze & Plan"}</span>
          </button>
        </form>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 ember-segment rounded-xl w-fit">
          {(
            [
              { id: "gaps", label: "Skill Gap Analysis" },
              { id: "daily-plan", label: "Daily Learning Plan" },
              { id: "resources", label: "Courses & Resources" },
              { id: "challenges", label: "Coding & Practice Challenges" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? "ember-tab-active"
                  : "border border-transparent text-[#B9A69B] hover:text-[#FFF1E8]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="text-[#8D7A70]">Presets:</span>
          {PRESET_ROLES.slice(0, 4).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => {
                setSelectedRole(role);
                runAnalysis(role, useDemoMode);
              }}
              className={`transition-colors whitespace-nowrap ${
                selectedRole.toLowerCase() === role.toLowerCase()
                  ? "text-[#FF743D] font-semibold"
                  : "text-[#B9A69B] hover:text-[#FFF1E8]"
              }`}
            >
              {role.split(" (")[0]}
            </button>
          ))}
        </div>
      </div>

      {(isReportOutdated || isPlanOutdated) && (
        <div className="ember-card rounded-2xl p-4 border-[#FF743D]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-[#FF965F] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[#FFD0AE]">
                {isReportOutdated
                  ? "Skill gap analysis needs reassessment"
                  : "Learning plan needs reassessment"}
              </p>
              <p className="mt-0.5 text-xs text-[#B9A69B]">
                {isReportOutdated && report
                  ? `Showing skill gap report for "${report.targetCareer}" while your active target career is "${activeTarget}".`
                  : learningPlan
                    ? `Your daily plan, resources, and challenges reflect "${learningPlan.targetCareer}" or an earlier skill set rather than "${activeTarget}".`
                    : `Regenerate for "${activeTarget}" to sync with your latest profile and skills.`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loading || isSyncing}
              onClick={() => runAnalysis(activeTarget, useDemoMode)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ember-btn-primary disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>Reassess for {activeTarget}</span>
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

      {(useDemoMode || sourceMode === "demo" || fallbackNotice) && (
        <div className="px-4 py-3 rounded-xl ember-notice text-xs">
          {fallbackNotice ??
            `Demo Mode — Sample skill gaps, study plan, curated resources, and challenges tailored for ${selectedRole}.`}
        </div>
      )}

      {error && (
        <div className="ember-card rounded-2xl p-4 border-[#FF743D]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-[#FF743D] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#FFF1E8]">
                Could not complete live AI request
              </p>
              <p className="mt-0.5 text-xs text-[#B9A69B]">{error}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => runAnalysis(selectedRole, useDemoMode)}
              className="px-3.5 py-2 rounded-xl text-xs font-medium ember-btn-secondary"
            >
              Retry
            </button>
            {!useDemoMode && (
              <button
                type="button"
                onClick={() => {
                  onEnableDemoMode();
                  runAnalysis(selectedRole, true);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold ember-btn-primary"
              >
                Use Demo Mode
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: SKILL GAP ANALYSIS */}
      {activeTab === "gaps" && (
        <>
          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-64 ember-card rounded-2xl animate-pulse"
                />
              ))}
            </div>
          ) : !report ? (
            <div className="ember-card rounded-2xl p-10 text-center space-y-4">
              <Layers className="h-8 w-8 text-[#FF965F] mx-auto" />
              <div>
                <h3 className="font-display text-lg font-semibold text-[#FFF1E8]">
                  No skill gap report generated yet
                </h3>
                <p className="mt-1 text-sm text-[#B9A69B]">
                  Select a target role above and click “Analyze & Plan”.
                </p>
              </div>
              <button
                type="button"
                onClick={() => runAnalysis(selectedRole, useDemoMode)}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold ember-btn-primary"
              >
                Run Skill Gap Check
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="ember-card-hero rounded-xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#FFAA79]">
                      Target Role Readiness
                      {readiness.isOutdated && " · Needs reassessment"}
                    </p>
                    <h3 className="mt-0.5 font-display text-lg font-semibold text-[#FFF1E8]">
                      {report.targetCareer}
                    </h3>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-2xl font-semibold text-[#FFD0AE] tabular-nums">
                      {readiness.hasData && readiness.percent !== null
                        ? `${readiness.percent}%`
                        : "—"}
                    </p>
                    <p className="text-xs text-[#B9A69B] tabular-nums">
                      {readiness.hasData
                        ? `${readiness.existingCount} existing · ${readiness.missingCount} missing`
                        : "Run analysis to evaluate skill readiness"}
                    </p>
                  </div>
                </div>
                <div className="mt-4 h-2.5 w-full rounded-full ember-progress-track overflow-hidden">
                  <div
                    className="h-full ember-progress-fill transition-all duration-200"
                    style={{
                      width: `${
                        readiness.hasData && readiness.percent !== null
                          ? readiness.percent
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <section className="lg:col-span-4 ember-card rounded-2xl p-6">
                  <h3 className="font-display text-base font-semibold text-[#FFD0AE]">
                    Existing Skills ({report.existingSkills.length})
                  </h3>
                  <p className="mt-1 text-xs text-[#B9A69B]">
                    Matched skills already in your profile.
                  </p>
                  <ul className="mt-4 space-y-2.5">
                    {report.existingSkills.map((skill) => (
                      <li
                        key={skill}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#171413] border border-[#3B302B] text-sm text-[#FFF1E8]"
                      >
                        <CheckCircle2 className="h-4 w-4 text-[#FF965F] shrink-0" />
                        <span>{skill}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="lg:col-span-5 ember-card rounded-2xl p-6">
                  <h3 className="font-display text-base font-semibold text-[#FFD0AE]">
                    Missing Skills ({report.missingSkills.length})
                  </h3>
                  <p className="mt-1 text-xs text-[#B9A69B]">
                    Add any skill to your profile once learned.
                  </p>

                  {report.missingSkills.length === 0 ? (
                    <div className="mt-4 p-4 rounded-xl bg-[#171413] border border-[#3B302B] text-sm text-[#FFD0AE]">
                      Every core requirement is covered! Practice challenges or build projects next.
                    </div>
                  ) : (
                    <div className="mt-4 divide-y divide-[#3B302B]">
                      {report.missingSkills.map((item) => (
                        <div key={item.name} className="py-3.5 first:pt-0 last:pb-0">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-[#FFF1E8]">
                                {item.name}
                              </p>
                              <p className="mt-0.5 text-xs text-[#FFAA79]">
                                Priority: {item.priority} · {item.category}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onMarkSkillLearned(item.name)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#171413] text-[#FFD0AE] hover:bg-[#FF743D] hover:text-[#101010] border border-[#3B302B] hover:border-transparent transition-all whitespace-nowrap shrink-0"
                            >
                              <Plus className="h-3 w-3" />
                              <span>Add to Skills</span>
                            </button>
                          </div>
                          <p className="mt-1.5 text-xs text-[#B9A69B] leading-relaxed">
                            {item.reason}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <aside className="lg:col-span-3 ember-card rounded-2xl p-6 space-y-5">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#FFD0AE]">
                      Priority Focus Areas
                    </h3>
                    <p className="mt-1 text-xs text-[#B9A69B]">
                      Highest-leverage topics to tackle first.
                    </p>
                  </div>
                  <div className="space-y-4">
                    {report.priorityAreas.map((area, idx) => (
                      <div
                        key={area.title}
                        className="pt-3 border-t border-[#3B302B] first:pt-0 first:border-t-0"
                      >
                        <p className="text-xs font-mono text-[#FF965F] tabular-nums">
                          Focus 0{idx + 1}
                        </p>
                        <h4 className="mt-1 text-sm font-semibold text-[#FFF1E8]">
                          {area.title}
                        </h4>
                        <p className="mt-1 text-xs text-[#B9A69B] leading-relaxed">
                          {area.action}
                        </p>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("daily-plan")}
                    className="w-full px-4 py-2.5 rounded-xl text-xs font-semibold ember-btn-primary"
                  >
                    View Daily Learning Plan
                  </button>
                </aside>
              </div>
            </div>
          )}
        </>
      )}

      {/* TAB 2: PERSONALIZED DAILY LEARNING PLAN */}
      {activeTab === "daily-plan" && (
        <section className="ember-card rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#FFD0AE]">
                5-Day Personalized Learning Plan
              </h3>
              <p className="mt-0.5 text-xs text-[#B9A69B]">
                Daily focused blocks designed around your target role and missing skills.
              </p>
            </div>
            <button
              type="button"
              disabled={planLoading}
              onClick={() => refreshLearningBundle(useDemoMode)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold ember-btn-secondary text-[#FFD0AE]"
            >
              {planLoading ? "Refreshing..." : "Regenerate Daily Plan"}
            </button>
          </div>

          {!learningPlan || learningPlan.dailyPlan.length === 0 ? (
            <div className="p-8 text-center space-y-3 bg-[#171413] border border-[#3B302B] rounded-xl">
              <p className="text-sm text-[#B9A69B]">
                Generate a learning plan tailored to {selectedRole}.
              </p>
              <button
                type="button"
                onClick={() => refreshLearningBundle(useDemoMode)}
                className="px-4 py-2 rounded-xl text-xs font-semibold ember-btn-primary"
              >
                Generate Daily Plan
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#3B302B]">
              {learningPlan.dailyPlan.map((block) => {
                const key = `${learningPlan.targetCareer}::${block.day}`;
                const done = completedDailyKeys.includes(key);
                return (
                  <div
                    key={block.day}
                    className="py-4 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleDailyLearning(key)}
                      className="flex items-start gap-3 text-left flex-1"
                    >
                      {done ? (
                        <CheckCircle2 className="h-5 w-5 text-[#FF743D] shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="h-5 w-5 text-[#8D7A70] shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="text-xs font-mono text-[#FFAA79]">
                          {block.day} · {block.duration}
                        </p>
                        <h4
                          className={`mt-0.5 text-sm font-semibold ${
                            done
                              ? "line-through text-[#8D7A70]"
                              : "text-[#FFF1E8]"
                          }`}
                        >
                          {block.focusTopic}
                        </h4>
                        <p className="mt-1 text-xs text-[#B9A69B] leading-relaxed">
                          {block.activity}
                        </p>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: RECOMMENDED COURSES & RESOURCES */}
      {activeTab === "resources" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#FFD0AE]">
                Recommended Courses & Learning Resources
              </h3>
              <p className="mt-0.5 text-xs text-[#B9A69B]">
                Curated guides and free courses matching {selectedRole}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("projects")}
              className="text-xs font-medium text-[#FFAA79] hover:text-[#FFD0AE] transition-colors"
            >
              Apply in Build & Showcase
            </button>
          </div>

          {!learningPlan || learningPlan.resources.length === 0 ? (
            <div className="ember-card rounded-2xl p-8 text-center">
              <BookOpen className="h-7 w-7 text-[#FF965F] mx-auto mb-2" />
              <p className="text-sm text-[#B9A69B]">
                Run “Analyze & Plan” above to load role-specific learning resources.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {learningPlan.resources.map((res) => (
                <article
                  key={res.id}
                  className="ember-card rounded-2xl p-5 space-y-2 hover:border-[#56453E] transition-colors"
                >
                  <p className="text-xs text-[#FFAA79]">
                    {res.skillTag} · {res.format} · {res.cost}
                  </p>
                  <h4 className="font-display text-base font-semibold text-[#FFF1E8]">
                    {res.title}
                  </h4>
                  <p className="text-xs text-[#FFD0AE]">{res.provider}</p>
                  <p className="text-xs text-[#B9A69B] leading-relaxed">
                    {res.summary}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: CODING & PRACTICE CHALLENGES */}
      {activeTab === "challenges" && (
        <section className="space-y-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#FFD0AE]">
              Role-Relevant Coding & Practice Challenges
            </h3>
            <p className="mt-0.5 text-xs text-[#B9A69B]">
              Practical exercises targeting real skills tested in {selectedRole} interviews.
            </p>
          </div>

          {!learningPlan || learningPlan.challenges.length === 0 ? (
            <div className="ember-card rounded-2xl p-8 text-center">
              <Code2 className="h-7 w-7 text-[#FF965F] mx-auto mb-2" />
              <p className="text-sm text-[#B9A69B]">
                Run “Analyze & Plan” above to generate challenges for {selectedRole}.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {learningPlan.challenges.map((ch) => {
                const stableId = makeStableChallengeId(
                  learningPlan.targetCareer,
                  ch.skillTag,
                  ch.title
                );
                const matchedId = completedChallengeIds.includes(ch.id)
                  ? ch.id
                  : completedChallengeIds.includes(stableId)
                    ? stableId
                    : ch.id;
                const done =
                  completedChallengeIds.includes(ch.id) ||
                  completedChallengeIds.includes(stableId);
                const hintOpen = openHintId === ch.id;
                return (
                  <article
                    key={ch.id}
                    className={`rounded-2xl p-6 space-y-3 transition-colors ${
                      done ? "ember-card-hero" : "ember-card"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#FFAA79]">
                          {ch.skillTag} · {ch.difficulty}
                        </p>
                        <h4 className="mt-0.5 font-display text-base font-semibold text-[#FFF1E8]">
                          {ch.title}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleChallengeComplete(matchedId)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                          done
                            ? "bg-[#171413] text-[#FFD0AE] border border-[#FF965F]/45"
                            : "ember-btn-primary"
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#FF743D]" />
                        ) : (
                          <Circle className="h-3.5 w-3.5" />
                        )}
                        <span>{done ? "Solved" : "Mark Solved"}</span>
                      </button>
                    </div>

                    <p className="text-sm text-[#E4D6CD] leading-relaxed">
                      {ch.prompt}
                    </p>

                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenHintId(hintOpen ? null : ch.id)
                        }
                        className="text-xs font-medium text-[#FFD0AE] hover:text-[#FF743D] transition-colors"
                      >
                        {hintOpen
                          ? "Hide Hint & Expected Outcome"
                          : "Show Approach Hint & Expected Outcome"}
                      </button>
                      {hintOpen && (
                        <div className="mt-2 p-3.5 rounded-lg bg-[#171413] border border-[#3B302B] space-y-2 text-xs text-[#E4D6CD]">
                          <p>
                            <span className="text-[#FFD0AE] font-medium">
                              Expected Outcome:{" "}
                            </span>
                            {ch.expectedOutcome}
                          </p>
                          <p className="text-[#B9A69B]">
                            <span className="text-[#FFD0AE] font-medium">
                              Approach Hint:{" "}
                            </span>
                            {ch.hint}
                          </p>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
