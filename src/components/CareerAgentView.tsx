import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import type {
  AgentMessage,
  PathoraState,
  SectionId,
  WeeklyActionPlan,
} from "../types/pathora";
import {
  calculateSkillReadiness,
  generateDemoWeeklyPlan,
} from "../data/demoEngine";
import { askCareerAgent, generateWeeklyActionPlan } from "../services/aiClient";

interface CareerAgentViewProps {
  state: PathoraState;
  useDemoMode: boolean;
  hasStaleModules?: boolean;
  isSyncing?: boolean;
  onReassessCareer?: () => void;
  onSaveWeeklyPlan: (plan: WeeklyActionPlan) => void;
  onToggleWeeklyItem: (itemId: string) => void;
  onAddMessage: (msg: AgentMessage) => void;
  onClearMessages: () => void;
  onEnableDemoMode: () => void;
  onNavigate: (section: SectionId) => void;
}

const STARTER_PROMPTS = [
  "What should I focus on this week based on my roadmap and applications?",
  "Review my current skill gaps and projects for my target career.",
  "How should I explain my portfolio projects in an internship interview?",
  "Help me balance my weekly learning plan alongside college exams.",
];

export function CareerAgentView({
  state,
  useDemoMode,
  hasStaleModules = false,
  isSyncing = false,
  onReassessCareer,
  onSaveWeeklyPlan,
  onToggleWeeklyItem,
  onAddMessage,
  onClearMessages,
  onEnableDemoMode,
  onNavigate,
}: CareerAgentViewProps) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [planLoading, setPlanLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [planNotice, setPlanNotice] = useState<string | null>(null);
  const [showContextDetails, setShowContextDetails] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const profile = state.profile;
  if (!profile) return null;

  const activeTarget = profile.targetCareer || profile.careerGoal;
  const totalTasks = state.roadmap.reduce((a, m) => a + m.tasks.length, 0);
  const completedTasks = state.roadmap.reduce(
    (a, m) => a + m.tasks.filter((t) => t.completed).length,
    0
  );
  const nextPendingTask = state.roadmap
    .flatMap((m) => m.tasks)
    .find((t) => !t.completed);
  const readiness = calculateSkillReadiness(
    state.skillGapReport,
    activeTarget,
    state.syncMeta?.staleModules?.skillGap
  );
  const missingSkills =
    readiness.hasData && !readiness.isOutdated
      ? state.skillGapReport?.missingSkills.map((m) => m.name).slice(0, 5) ?? []
      : [];
  const activeProjects = state.projects
    .filter((p) => p.status !== "Suggested")
    .map((p) => `${p.title} (${p.status})`);
  const ghDone = state.githubChecklist.filter((g) => g.completed).length;
  const appSummary = state.jobApplications
    .slice(0, 4)
    .map((a) => `${a.company} - ${a.roleTitle} [${a.status}]`)
    .join("; ");

  const skillGapSummary = !readiness.hasData
    ? "Not analyzed yet"
    : readiness.isOutdated
      ? `Outdated (was for ${state.skillGapReport?.targetCareer}; reassessment pending for ${activeTarget})`
      : `${readiness.percent}% ready (${readiness.existingCount} matched, ${readiness.missingCount} missing${
          missingSkills.length > 0 ? `: ${missingSkills.join(", ")}` : ""
        })`;

  const contextSummary = [
    `Student: ${profile.name} (${profile.educationYear}, ${profile.branch})`,
    `Active Target Career: ${activeTarget}`,
    `Career Goal: ${profile.careerGoal}`,
    `Skills (${profile.skills.length}): ${profile.skills.join(", ") || "None added yet"}`,
    `Interests: ${profile.interests.join(", ") || "General"}`,
    `Assessment: ${
      state.discoveryAssessment
        ? `${state.discoveryAssessment.dominantStyle} (Aptitude ${state.discoveryAssessment.aptitudeScore}/${state.discoveryAssessment.aptitudeTotal})`
        : "Not taken yet"
    }`,
    `Skill Gap Status: ${skillGapSummary}`,
    `Roadmap: ${completedTasks}/${totalTasks} tasks complete${
      nextPendingTask ? ` (next: ${nextPendingTask.label})` : ""
    }`,
    `Learning progress: ${state.completedDailyKeys.length} daily blocks completed, ${state.completedChallengeIds.length} challenges solved`,
    `Projects: ${activeProjects.join(", ") || "None started"} (GitHub checklist: ${ghDone}/${state.githubChecklist.length})`,
    `Applications (${state.jobApplications.length}): ${appSummary || "None logged"}, Saved opportunities: ${state.bookmarkedOpportunityIds.length}, Mock interviews practiced: ${state.interviewFeedbackHistory.length}`,
  ].join(". ");

  const isWeeklyPlanStale = Boolean(
    state.weeklyActionPlan && state.syncMeta?.staleModules?.weeklyPlan
  );
  const canAutoRefreshPreview =
    isWeeklyPlanStale &&
    useDemoMode &&
    !state.weeklyActionPlan?.items.some((i) => i.completed);

  const activeWeeklyPlan =
    !state.weeklyActionPlan || canAutoRefreshPreview
      ? generateDemoWeeklyPlan(state)
      : state.weeklyActionPlan;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [state.agentMessages.length, loading]);

  const handleGenerateWeeklyPlan = async (forceDemo = useDemoMode) => {
    setPlanLoading(true);
    setError(null);
    setPlanNotice(null);
    try {
      const res = await generateWeeklyActionPlan(
        state,
        contextSummary,
        forceDemo
      );
      onSaveWeeklyPlan(res.data);
      setPlanNotice(
        !forceDemo && res.source === "demo" ? res.notice ?? null : null
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not generate weekly action plan."
      );
    } finally {
      setPlanLoading(false);
    }
  };

  const sendMessage = async (textToSend: string, forceDemo = useDemoMode) => {
    const clean = textToSend.trim();
    if (!clean || loading) return;

    const userMsg: AgentMessage = {
      id: `msg-u-${Date.now()}`,
      role: "user",
      content: clean,
      timestamp: new Date().toISOString(),
    };
    onAddMessage(userMsg);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const result = await askCareerAgent(
        state,
        clean,
        [...state.agentMessages, userMsg],
        contextSummary,
        forceDemo
      );
      const replyMsg: AgentMessage = {
        id: `msg-a-${Date.now()}`,
        role: "assistant",
        content: result.data,
        timestamp: new Date().toISOString(),
        mode: result.source,
      };
      onAddMessage(replyMsg);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to reach AI Career Agent."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FFF1E8]">
            AI Career Agent
          </h2>
          <p className="mt-1 text-sm text-[#B9A69B]">
            Connects your profile, skills, projects, and applications into weekly action plans.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={planLoading}
            onClick={() => handleGenerateWeeklyPlan(useDemoMode)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold ember-btn-primary disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${planLoading ? "animate-spin" : ""}`}
            />
            <span>
              {planLoading ? "Planning..." : "Refresh Weekly Action Plan"}
            </span>
          </button>

          {state.agentMessages.length > 0 && (
            <button
              type="button"
              onClick={onClearMessages}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium ember-btn-secondary text-[#B9A69B] hover:text-[#FFF1E8] whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Chat</span>
            </button>
          )}
        </div>
      </div>

      {isWeeklyPlanStale && !canAutoRefreshPreview && (
        <div className="ember-card rounded-xl p-4 border-[#FF743D]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#FFD0AE]">
            Your profile, target career, or skills changed since this weekly plan was generated. Refresh to sync your weekly action plan for {activeTarget}.
          </p>
          <button
            type="button"
            disabled={planLoading}
            onClick={() => handleGenerateWeeklyPlan(useDemoMode)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold ember-btn-primary disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${planLoading ? "animate-spin" : ""}`}
            />
            <span>Refresh Weekly Plan</span>
          </button>
        </div>
      )}

      {(useDemoMode || activeWeeklyPlan.mode === "demo" || planNotice) && (
        <div className="px-4 py-2.5 rounded-xl ember-notice text-xs">
          {planNotice ??
            "Demo Mode — Guidance and weekly action plans are synthesized locally from your connected profile, skills, projects, roadmap, and applications."}
        </div>
      )}

      {/* Next Best Action + Weekly Action Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-5 ember-card-hero rounded-xl p-5 space-y-3.5">
          <p className="text-xs font-mono text-[#FFAA79]">
            Next Best Action ·{" "}
            {activeWeeklyPlan.mode === "demo" ? "Demo Mode" : "Live AI"}
          </p>
          <h3 className="font-display text-lg font-semibold text-[#FFF1E8]">
            {activeWeeklyPlan.nextBestAction.title}
          </h3>
          <p className="text-xs text-[#E4D6CD] leading-relaxed">
            {activeWeeklyPlan.nextBestAction.reason}
          </p>
          <button
            type="button"
            onClick={() =>
              onNavigate(activeWeeklyPlan.nextBestAction.targetModule)
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold ember-btn-primary"
          >
            <span>{activeWeeklyPlan.nextBestAction.ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>

        <section className="lg:col-span-7 ember-card rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-base font-semibold text-[#FFD0AE]">
              Personalized Weekly Action Plan
            </h3>
            <span className="text-xs font-mono text-[#FFAA79] tabular-nums">
              {activeWeeklyPlan.items.filter((i) => i.completed).length}/
              {activeWeeklyPlan.items.length} done
            </span>
          </div>

          <ul className="divide-y divide-[#3B302B]">
            {activeWeeklyPlan.items.map((item) => (
              <li
                key={item.id}
                className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (!state.weeklyActionPlan) {
                      onSaveWeeklyPlan(activeWeeklyPlan);
                    }
                    onToggleWeeklyItem(item.id);
                  }}
                  className="flex items-start gap-2.5 text-left flex-1 min-w-0"
                >
                  {item.completed ? (
                    <CheckCircle2 className="h-4 w-4 text-[#FF743D] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="h-4 w-4 text-[#8D7A70] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono text-[#FFAA79]">
                      {item.dayOrBlock}
                    </p>
                    <p
                      className={`text-xs ${
                        item.completed
                          ? "line-through text-[#8D7A70]"
                          : "text-[#FFF1E8]"
                      }`}
                    >
                      {item.task}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(item.linkedModule)}
                  className="text-xs font-medium text-[#FFD0AE] hover:text-[#FF743D] transition-colors whitespace-nowrap shrink-0"
                >
                  Open
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Chat Thread */}
        <section className="lg:col-span-8 ember-card rounded-xl flex flex-col h-[500px] overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {state.agentMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 space-y-4">
                <Bot className="h-7 w-7 text-[#FF743D]" />
                <div className="max-w-md">
                  <h3 className="font-display text-base font-semibold text-[#FFF1E8]">
                    Ask anything about your career plan
                  </h3>
                  <p className="mt-1 text-xs text-[#B9A69B]">
                    Connected to your skills ({profile.skills.length}), projects ({activeProjects.length}), roadmap, and {state.jobApplications.length} tracked application(s).
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 max-w-xl">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="text-left px-3 py-2 rounded-lg text-xs bg-[#171413] text-[#FFD0AE] hover:bg-[#29211E] border border-[#3B302B] hover:border-[#FF965F]/40 transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {state.agentMessages.map((msg) => {
                  const isUser = msg.role === "user";
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                          isUser
                            ? "bg-[#FF743D] text-[#101010] font-medium"
                            : "bg-[#171413] text-[#FFF1E8] border border-[#3B302B]"
                        }`}
                      >
                        {!isUser && (
                          <p className="text-[11px] font-medium text-[#FFAA79] mb-1">
                            PATHORA Agent ·{" "}
                            {msg.mode === "demo" ? "Demo Mode" : "Live AI"}
                          </p>
                        )}
                        {msg.content}
                      </div>
                    </div>
                  );
                })}
                {loading && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl px-4 py-3 text-xs text-[#FFD0AE] bg-[#171413] border border-[#3B302B]">
                      Thinking through your connected workspace...
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </>
            )}
          </div>

          {error && (
            <div className="mx-4 mb-3 p-3 rounded-xl bg-[#171413] border border-[#FF743D]/45 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-[#FFF1E8]">
                <AlertCircle className="h-4 w-4 text-[#FF743D] shrink-0" />
                <span>{error}</span>
              </div>
              {!useDemoMode && (
                <button
                  type="button"
                  onClick={() => {
                    onEnableDemoMode();
                    const lastUser = [...state.agentMessages]
                      .reverse()
                      .find((m) => m.role === "user");
                    if (lastUser) {
                      sendMessage(lastUser.content, true);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold ember-btn-primary"
                >
                  Switch to Demo Mode
                </button>
              )}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3.5 border-t border-[#3B302B] bg-[#171413]/50 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for weekly priorities, interview tips, or project guidance..."
              className="flex-1 px-3.5 py-2 rounded-lg text-sm ember-input"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold ember-btn-primary disabled:opacity-50 whitespace-nowrap"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </section>

        {/* Connected Context Sidebar */}
        <aside className="lg:col-span-4 ember-card rounded-xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-[#FFD0AE]">
                Connected Context
              </h3>
              <p className="mt-0.5 text-xs text-[#B9A69B]">
                {activeTarget}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowContextDetails((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#FFD0AE] hover:text-[#FFF1E8] shrink-0"
            >
              <span>{showContextDetails ? "Hide Details" : "Context Details"}</span>
              {showContextDetails ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <div className="text-xs text-[#E4D6CD] space-y-1 tabular-nums">
            <p>
              {readiness.hasData
                ? readiness.isOutdated
                  ? "Readiness: Outdated"
                  : `Readiness: ${readiness.percent}%`
                : "Readiness: Pending"}
              {" · "}
              {completedTasks}/{totalTasks} tasks · {activeProjects.length} projects
            </p>
            <p className="text-[#8D7A70]">
              {profile.skills.length} skills · {state.jobApplications.length} applications
            </p>
          </div>

          {showContextDetails && (
            <div className="space-y-3 text-xs divide-y divide-[#3B302B] pt-2 border-t border-[#3B302B]">
              <div className="pt-2 first:pt-0">
                <p className="text-[#B9A69B]">Student & Target</p>
                <p className="mt-0.5 font-medium text-[#FFF1E8]">
                  {profile.name} · {profile.educationYear} {profile.branch}
                </p>
                <p className="mt-0.5 text-[#B9A69B]">
                  Goal: {profile.careerGoal}
                </p>
              </div>
              <div className="pt-2.5">
                <p className="text-[#B9A69B]">
                  Discover, Readiness & Skills ({profile.skills.length})
                </p>
                <p className="mt-0.5 text-[#FFF1E8]">
                  {state.discoveryAssessment
                    ? `${state.discoveryAssessment.dominantStyle} (${state.discoveryAssessment.aptitudeScore}/${state.discoveryAssessment.aptitudeTotal})`
                    : "Quiz pending"}
                </p>
                <p className="mt-0.5 text-[#B9A69B]">
                  {profile.skills.length > 0
                    ? profile.skills.join(" · ")
                    : "No skills added yet"}
                </p>
                {profile.interests.length > 0 && (
                  <p className="mt-0.5 text-[#8D7A70]">
                    Interests: {profile.interests.join(" · ")}
                  </p>
                )}
              </div>
              <div className="pt-2.5">
                <p className="text-[#B9A69B]">Learning & GitHub</p>
                <p className="mt-0.5 text-[#FFF1E8] tabular-nums">
                  {state.completedDailyKeys.length} daily blocks ·{" "}
                  {state.completedChallengeIds.length} challenges · {ghDone}/
                  {state.githubChecklist.length} GitHub checks
                </p>
              </div>
            </div>
          )}

          {hasStaleModules && onReassessCareer && (
            <div className="pt-2 border-t border-[#3B302B]">
              <button
                type="button"
                disabled={isSyncing}
                onClick={onReassessCareer}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold ember-btn-secondary text-[#FFD0AE] disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[#FF965F] ${isSyncing ? "animate-spin" : ""}`}
                />
                <span>
                  {isSyncing
                    ? "Syncing Workspace..."
                    : "Reassess Career Modules"}
                </span>
              </button>
            </div>
          )}

          <div className="pt-2 border-t border-[#3B302B] space-y-2">
            <p className="text-xs font-semibold text-[#FFD0AE]">
              Quick Prompts
            </p>
            {STARTER_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(p)}
                className="w-full text-left px-3 py-2 rounded-lg text-xs bg-[#171413] text-[#E4D6CD] hover:text-[#FFF1E8] hover:border-[#FF965F]/40 border border-[#3B302B] transition-colors"
              >
                {p}
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
