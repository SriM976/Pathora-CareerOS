/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, RefreshCw, X } from "lucide-react";
import type {
  LearningPlanBundle,
  PathoraState,
  SectionId,
  SkillGapReport,
  StudentProfile,
  SyncFeedback,
} from "./types/pathora";
import {
  computeSyncFeedback,
  reduceSyncedModules,
  usePathoraState,
  type BatchSyncPayload,
} from "./hooks/usePathoraState";
import {
  analyzeSkillGap,
  buildCareerRoadmap,
  checkAiHealth,
  discoverCareers,
  generateIdentityCopy,
  generateLearningPlan,
  generateWeeklyActionPlan,
  suggestProjects,
} from "./services/aiClient";
import { generateDemoWeeklyPlan } from "./data/demoEngine";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { OnboardingView } from "./components/OnboardingView";

const DashboardView = lazy(() => import("./components/DashboardView").then(m => ({ default: m.DashboardView })));

const CareerDiscoveryView = lazy(() => import("./components/CareerDiscoveryView").then(m => ({ default: m.CareerDiscoveryView })));
const SkillGapView = lazy(() => import("./components/SkillGapView").then(m => ({ default: m.SkillGapView })));
const RoadmapView = lazy(() => import("./components/RoadmapView").then(m => ({ default: m.RoadmapView })));
const ProjectBuilderView = lazy(() => import("./components/ProjectBuilderView").then(m => ({ default: m.ProjectBuilderView })));
const OpportunitiesView = lazy(() => import("./components/OpportunitiesView").then(m => ({ default: m.OpportunitiesView })));
const IdentityView = lazy(() => import("./components/IdentityView").then(m => ({ default: m.IdentityView })));
const InternshipsJobsView = lazy(() => import("./components/InternshipsJobsView").then(m => ({ default: m.InternshipsJobsView })));
const CareerAgentView = lazy(() => import("./components/CareerAgentView").then(m => ({ default: m.CareerAgentView })));

interface ReassessOptions {
  targetOverride?: string;
  profileOverride?: StudentProfile;
  includeDiscovery?: boolean;
  skipSkillGapAndPlan?: boolean;
  precomputedSkillGap?: SkillGapReport;
  precomputedLearningPlan?: LearningPlanBundle;
  overrideDemoMode?: boolean;
  reasonLabel?: string;
}

function sameText(a?: string, b?: string): boolean {
  return (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();
}

function normalizeListKey(items: string[]): string {
  return [...items]
    .map((s) => s.trim().toLowerCase())
    .sort()
    .join("|");
}

export default function App() {
  const {
    state,
    saveProfile,
    saveDiscoveryAssessment,
    addSkill,
    removeSkill,
    setTargetCareer,
    setCareerRecommendations,
    setSkillGapReport,
    setLearningPlan,
    toggleDailyLearning,
    toggleChallengeComplete,
    setRoadmap,
    toggleRoadmapTask,
    toggleMilestoneAll,
    addCustomMilestone,
    addTaskToMilestone,
    removeMilestone,
    addCadenceGoal,
    toggleCadenceGoal,
    removeCadenceGoal,
    setProjects,
    updateProjectStatus,
    updateProjectNotes,
    addCustomProject,
    toggleGithubChecklist,
    toggleBookmarkOpportunity,
    setIdentityDraft,
    setResumeData,
    addInterviewFeedback,
    addJobApplication,
    updateJobApplicationStatus,
    removeJobApplication,
    setWeeklyActionPlan,
    toggleWeeklyActionItem,
    applySyncedModules,
    addAgentMessage,
    clearAgentMessages,
    setPreferDemoMode,
    enterDemoMode,
    resetDemoMode,
    exitDemoMode,
  } = usePathoraState();

  const [activeSection, setActiveSection] = useState<SectionId>("dashboard");
  const [editingProfile, setEditingProfile] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [aiAvailable, setAiAvailable] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<SyncFeedback>({
    status: "idle",
    message: null,
  });

  const syncRunIdRef = useRef(0);
  const lastSyncOptionsRef = useRef<ReassessOptions | null>(null);

  useEffect(() => {
    let mounted = true;
    checkAiHealth().then((status) => {
      if (mounted) {
        setAiAvailable(status.aiAvailable);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const effectiveDemoMode = !aiAvailable || state.preferDemoMode;
  const activeTarget = state.profile
    ? state.profile.targetCareer || state.profile.careerGoal
    : "";
  const stale = state.syncMeta?.staleModules ?? {};

  const isSkillGapOutdated = Boolean(
    state.skillGapReport &&
      (stale.skillGap || !sameText(state.skillGapReport.targetCareer, activeTarget))
  );
  const isLearningPlanOutdated = Boolean(
    state.learningPlan &&
      (stale.learningPlan || !sameText(state.learningPlan.targetCareer, activeTarget))
  );
  const isRoadmapOutdated = Boolean(
    state.roadmap.length > 0 &&
      (stale.roadmap ||
        (state.syncMeta?.roadmapTarget &&
          !sameText(state.syncMeta.roadmapTarget, activeTarget)))
  );
  const isProjectsOutdated = Boolean(
    state.projects.length > 0 &&
      (stale.projects ||
        (state.syncMeta?.projectsTarget &&
          !sameText(state.syncMeta.projectsTarget, activeTarget)))
  );
  const isIdentityOutdated = Boolean(
    state.identityDraft &&
      (stale.identity ||
        (state.syncMeta?.identityTarget &&
          !sameText(state.syncMeta.identityTarget, activeTarget)))
  );
  const isDiscoveryOutdated = Boolean(
    state.careerRecommendations.length > 0 && stale.discovery
  );

  const isWeeklyPlanOutdated = Boolean(
    state.weeklyActionPlan && stale.weeklyPlan
  );

  const hasStaleModules = Boolean(
    isDiscoveryOutdated ||
      isSkillGapOutdated ||
      isLearningPlanOutdated ||
      isRoadmapOutdated ||
      isProjectsOutdated ||
      isIdentityOutdated ||
      isWeeklyPlanOutdated
  );

  const runCareerReassessment = useCallback(
    async (options: ReassessOptions = {}) => {
      const baseProfile = options.profileOverride ?? state.profile;
      if (!baseProfile) return;

      const target = (
        options.targetOverride ??
        baseProfile.targetCareer ??
        baseProfile.careerGoal
      ).trim();
      if (!target) return;

      const useDemo = options.overrideDemoMode ?? effectiveDemoMode;
      const profileForSync: StudentProfile = {
        ...baseProfile,
        targetCareer: target,
      };

      const runId = ++syncRunIdRef.current;
      lastSyncOptionsRef.current = {
        ...options,
        targetOverride: target,
        profileOverride: profileForSync,
      };

      setSyncFeedback({
        status: "syncing",
        message:
          options.reasonLabel ??
          `Synchronizing career recommendations, skill gaps, roadmap, and projects for "${target}"...`,
      });

      const payload: BatchSyncPayload = { targetCareer: target };
      const syncedLabels: string[] = [];
      const failedLabels: string[] = [];

      const shouldRunDiscovery = Boolean(options.includeDiscovery);
      const hasPrecomputedGap = Boolean(options.precomputedSkillGap);

      const [discoveryRes, skillGapRes, roadmapRes] = await Promise.allSettled([
        shouldRunDiscovery
          ? discoverCareers(profileForSync, useDemo, state.discoveryAssessment)
          : Promise.resolve(null),
        hasPrecomputedGap || options.skipSkillGapAndPlan
          ? Promise.resolve(null)
          : analyzeSkillGap(profileForSync, target, useDemo),
        buildCareerRoadmap(profileForSync, target, useDemo),
      ]);

      if (shouldRunDiscovery) {
        if (discoveryRes.status === "fulfilled" && discoveryRes.value) {
          payload.careerRecommendations = discoveryRes.value.data;
          syncedLabels.push("Discover Paths");
        } else if (discoveryRes.status === "rejected") {
          failedLabels.push("Discover Paths");
        }
      }

      if (options.precomputedSkillGap) {
        payload.skillGapReport = options.precomputedSkillGap;
        syncedLabels.push("Skill Gap Analysis");
      } else if (!options.skipSkillGapAndPlan) {
        if (skillGapRes.status === "fulfilled" && skillGapRes.value) {
          payload.skillGapReport = skillGapRes.value.data;
          syncedLabels.push("Skill Gap Analysis");
        } else if (skillGapRes.status === "rejected") {
          failedLabels.push("Skill Gap Analysis");
        }
      }

      if (roadmapRes.status === "fulfilled" && roadmapRes.value) {
        payload.roadmap = roadmapRes.value.data;
        syncedLabels.push("Roadmap");
      } else if (roadmapRes.status === "rejected") {
        failedLabels.push("Roadmap");
      }

      const missingSkillsForNext =
        payload.skillGapReport?.missingSkills.map((m) => m.name) ??
        (state.skillGapReport && sameText(state.skillGapReport.targetCareer, target)
          ? state.skillGapReport.missingSkills.map((m) => m.name)
          : []);

      const priorChallengesForTarget =
        state.learningPlan && sameText(state.learningPlan.targetCareer, target)
          ? state.learningPlan.challenges
          : undefined;

      const hasPrecomputedPlan = Boolean(options.precomputedLearningPlan);

      const [learnPlanRes, projectsRes] = await Promise.allSettled([
        hasPrecomputedPlan || options.skipSkillGapAndPlan
          ? Promise.resolve(null)
          : generateLearningPlan(
              profileForSync,
              target,
              missingSkillsForNext,
              useDemo,
              priorChallengesForTarget
            ),
        suggestProjects(profileForSync, target, missingSkillsForNext, useDemo),
      ]);

      if (options.precomputedLearningPlan) {
        payload.learningPlan = options.precomputedLearningPlan;
        syncedLabels.push("Learn & Upskill");
      } else if (!options.skipSkillGapAndPlan) {
        if (learnPlanRes.status === "fulfilled" && learnPlanRes.value) {
          payload.learningPlan = learnPlanRes.value.data;
          syncedLabels.push("Learn & Upskill");
        } else if (learnPlanRes.status === "rejected") {
          failedLabels.push("Learn & Upskill");
        }
      }

      if (projectsRes.status === "fulfilled" && projectsRes.value) {
        payload.projects = projectsRes.value.data;
        syncedLabels.push("Project Builder");
      } else if (projectsRes.status === "rejected") {
        failedLabels.push("Project Builder");
      }

      if (state.identityDraft) {
        const activeSavedProjects = state.projects.filter(
          (p) => p.status !== "Suggested" || Boolean(p.notes?.trim())
        );
        const activeTitles = new Set(
          activeSavedProjects.map((p) => p.title.toLowerCase())
        );
        const candidateProjects = payload.projects ?? state.projects;
        const combinedProjects = [
          ...activeSavedProjects,
          ...candidateProjects.filter(
            (p) => !activeTitles.has(p.title.toLowerCase())
          ),
        ];
        const prioritizedProjects = [
          ...combinedProjects.filter((p) => p.status !== "Suggested"),
          ...combinedProjects.filter((p) => p.status === "Suggested"),
        ].slice(0, 3);

        try {
          const identityRes = await generateIdentityCopy(
            profileForSync,
            prioritizedProjects,
            state.identityDraft.tone,
            useDemo
          );
          payload.identityDraft = identityRes.data;
          syncedLabels.push("Professional Identity");
        } catch {
          failedLabels.push("Professional Identity");
        }
      }

      const snapshotState = reduceSyncedModules(
        {
          ...state,
          profile: profileForSync,
        },
        payload
      );

      if (useDemo) {
        payload.weeklyActionPlan = generateDemoWeeklyPlan(snapshotState);
        syncedLabels.push("AI Career Agent Plan");
      } else {
        try {
          const summary = `Target Career: ${target}. Skills: ${
            profileForSync.skills.join(", ") || "None"
          }. Missing skills: ${
            missingSkillsForNext.slice(0, 5).join(", ") || "Pending"
          }.`;
          const weeklyRes = await generateWeeklyActionPlan(
            snapshotState,
            summary,
            false
          );
          payload.weeklyActionPlan = weeklyRes.data;
          syncedLabels.push("AI Career Agent Plan");
        } catch {
          failedLabels.push("AI Career Agent Plan");
        }
      }

      if (syncRunIdRef.current !== runId) {
        return;
      }

      const postSyncState = reduceSyncedModules(
        {
          ...state,
          profile: profileForSync,
        },
        payload
      );

      applySyncedModules(payload);

      setSyncFeedback(
        computeSyncFeedback({
          nextState: postSyncState,
          targetCareer: target,
          syncedLabels,
          failedLabels,
        })
      );
    },
    [applySyncedModules, effectiveDemoMode, state]
  );

  const handleOnboardingComplete = (profile: StudentProfile) => {
    const isFirstSetup = state.profile === null;
    const prevProfile = state.profile;
    saveProfile(profile, isFirstSetup);
    setEditingProfile(false);

    if (!isFirstSetup && prevProfile) {
      const target = (profile.targetCareer || profile.careerGoal).trim();
      const prevTarget = (
        prevProfile.targetCareer || prevProfile.careerGoal
      ).trim();
      const changed =
        !sameText(prevTarget, target) ||
        !sameText(prevProfile.careerGoal, profile.careerGoal) ||
        !sameText(prevProfile.branch, profile.branch) ||
        prevProfile.educationYear !== profile.educationYear ||
        normalizeListKey(prevProfile.skills) !==
          normalizeListKey(profile.skills) ||
        normalizeListKey(prevProfile.interests) !==
          normalizeListKey(profile.interests);

      if (changed) {
        void runCareerReassessment({
          targetOverride: target,
          profileOverride: { ...profile, targetCareer: target },
          includeDiscovery: true,
          reasonLabel: `Updating career matches and modules for your edited profile (${target})...`,
        });
      }
    }
  };

  const handleSetTargetFromDiscovery = (careerTitle: string) => {
    if (!state.profile) return;
    const clean = careerTitle.trim();
    if (!clean) return;
    const isSame = sameText(activeTarget, clean);
    setTargetCareer(clean);

    if (
      !isSame ||
      isSkillGapOutdated ||
      isLearningPlanOutdated ||
      isRoadmapOutdated ||
      isProjectsOutdated
    ) {
      void runCareerReassessment({
        targetOverride: clean,
        profileOverride: { ...state.profile, targetCareer: clean },
        includeDiscovery: false,
        reasonLabel: `Synchronizing Skill Gap, Learn & Upskill, Roadmap, and Projects for "${clean}"...`,
      });
    } else {
      setSyncFeedback({
        status: "success",
        message: `"${clean}" is active and synchronized across all modules.`,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const handleSetTargetFromSkillGap = (careerTitle: string) => {
    if (!state.profile) return;
    const clean = careerTitle.trim();
    if (!clean) return;
    syncRunIdRef.current += 1;
    setTargetCareer(clean);
    setSyncFeedback((prev) =>
      prev.status === "idle" ? prev : { status: "idle", message: null }
    );
  };

  const handleSyncAfterSkillGap = useCallback(
    async ({
      targetCareer: target,
      skillGapReport,
      learningPlan,
      forceDemoMode,
    }: {
      targetCareer: string;
      skillGapReport: SkillGapReport;
      learningPlan: LearningPlanBundle;
      forceDemoMode: boolean;
    }) => {
      if (!state.profile) return;
      const profileForTarget: StudentProfile = {
        ...state.profile,
        targetCareer: target,
      };
      await runCareerReassessment({
        targetOverride: target,
        profileOverride: profileForTarget,
        includeDiscovery: false,
        precomputedSkillGap: skillGapReport,
        precomputedLearningPlan: learningPlan,
        overrideDemoMode: forceDemoMode,
        reasonLabel: `Synchronizing Roadmap, Project Builder, and Weekly Plan for "${target}"...`,
      });
    },
    [runCareerReassessment, state.profile]
  );

  const handleClearGlobalSyncBanner = useCallback(() => {
    setSyncFeedback((prev) =>
      prev.status === "idle" ? prev : { status: "idle", message: null }
    );
  }, []);

  const handleAddSkill = (skill: string) => {
    const clean = skill.trim();
    if (!clean) return;
    const alreadyExists = state.profile?.skills.some((s) =>
      sameText(s, clean)
    );
    addSkill(clean);
    if (!alreadyExists) {
      setSyncFeedback({
        status: "success",
        message: `Added "${clean}" — skill profile and role gap readiness recalculated.`,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const handleRemoveSkill = (skill: string) => {
    removeSkill(skill);
    setSyncFeedback({
      status: "success",
      message: `Removed "${skill}" — skill profile and role gap readiness recalculated.`,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleReassessCareer = () => {
    if (!state.profile) return;
    void runCareerReassessment({
      targetOverride: activeTarget,
      profileOverride: state.profile,
      includeDiscovery:
        isDiscoveryOutdated || state.careerRecommendations.length === 0,
      reasonLabel: `Reassessing career modules for "${activeTarget}"...`,
    });
  };

  const handleEnterDemo = useCallback(() => {
    syncRunIdRef.current += 1;
    lastSyncOptionsRef.current = null;
    enterDemoMode();
    setActiveSection("dashboard");
    setEditingProfile(false);
    setMobileNavOpen(false);
    setSyncFeedback({ status: "idle", message: null });
  }, [enterDemoMode]);

  const handleResetDemo = useCallback(() => {
    syncRunIdRef.current += 1;
    lastSyncOptionsRef.current = null;
    resetDemoMode();
    setEditingProfile(false);
    setSyncFeedback({
      status: "success",
      message: "Sample demo workspace restored to its initial state.",
      updatedAt: new Date().toISOString(),
    });
  }, [resetDemoMode]);

  const handleExitDemo = useCallback(() => {
    syncRunIdRef.current += 1;
    lastSyncOptionsRef.current = null;
    exitDemoMode();
    setActiveSection("dashboard");
    setEditingProfile(false);
    setMobileNavOpen(false);
    setSyncFeedback({ status: "idle", message: null });
  }, [exitDemoMode]);

  if (!state.profile || editingProfile) {
    return (
      <OnboardingView
        initialProfile={state.profile}
        isEditing={Boolean(state.profile)}
        isDemoProfile={Boolean(state.isDemoProfile)}
        onComplete={handleOnboardingComplete}
        onExploreDemo={handleEnterDemo}
        onCancel={state.profile ? () => setEditingProfile(false) : undefined}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#101010] text-[#FFF1E8] flex relative">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        profile={state.profile}
        isDemoProfile={Boolean(state.isDemoProfile)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        onEditProfile={() => setEditingProfile(true)}
        onExploreDemo={handleEnterDemo}
        onExitDemo={handleExitDemo}
      />

      <div className="flex-1 min-w-0 flex flex-col ember-ambient-bg">
        <TopBar
          activeSection={activeSection}
          targetCareer={activeTarget}
          aiAvailable={aiAvailable}
          useDemoMode={effectiveDemoMode}
          isDemoProfile={Boolean(state.isDemoProfile)}
          hasStaleModules={hasStaleModules}
          isSyncing={syncFeedback.status === "syncing"}
          onReassessCareer={handleReassessCareer}
          onToggleDemoMode={() => setPreferDemoMode(!state.preferDemoMode)}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onEditProfile={() => setEditingProfile(true)}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-10 py-6 sm:py-8 max-w-[1200px] w-full mx-auto">
          {state.isDemoProfile && (
            <div
              role="region"
              aria-label="Sample demo profile controls"
              className="mb-5 rounded-xl px-4 py-3 border border-[#FF743D]/45 bg-[#211B19] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FFAA79]">
                  SAMPLE DEMO PROFILE
                </p>
                <p className="text-xs text-[#E4D6CD] leading-relaxed">
                  Exploring a fictional student workspace ({state.profile.name}). Existing saved browser data is preserved separately and never overwritten.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ember-btn-secondary whitespace-nowrap"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-[#FF743D]" />
                  <span>Reset Demo</span>
                </button>
                <button
                  type="button"
                  onClick={handleExitDemo}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold ember-btn-primary whitespace-nowrap"
                >
                  Exit Demo
                </button>
              </div>
            </div>
          )}
          {(syncFeedback.status !== "idle" || hasStaleModules) && (
            <div
              role="status"
              aria-live="polite"
              className={`mb-6 rounded-xl px-4 py-2.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                syncFeedback.status === "error"
                  ? "bg-[#211B19] border-[#FF743D]/55"
                  : syncFeedback.status === "syncing"
                    ? "bg-[#171413] border-[#3B302B]"
                    : syncFeedback.status === "success" && !hasStaleModules
                      ? "bg-[#171413] border-[#3B302B]"
                      : "bg-[#211B19] border-[#FF743D]/40"
              }`}
            >
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                {syncFeedback.status === "syncing" ? (
                  <RefreshCw className="h-4 w-4 text-[#FF743D] animate-spin shrink-0 mt-0.5 sm:mt-0" />
                ) : syncFeedback.status === "error" ? (
                  <AlertCircle className="h-4 w-4 text-[#FF743D] shrink-0 mt-0.5 sm:mt-0" />
                ) : syncFeedback.status === "success" && !hasStaleModules ? (
                  <CheckCircle2 className="h-4 w-4 text-[#FF743D] shrink-0 mt-0.5 sm:mt-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-[#FFAA79] shrink-0 mt-0.5 sm:mt-0" />
                )}
                <p className="text-xs text-[#E4D6CD] leading-relaxed">
                  {syncFeedback.status !== "idle" && syncFeedback.message
                    ? syncFeedback.message
                    : `Profile or target career changed — some recommendations are outdated for "${activeTarget}" and need reassessment.`}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {syncFeedback.status === "error" && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (lastSyncOptionsRef.current) {
                          void runCareerReassessment(lastSyncOptionsRef.current);
                        } else {
                          handleReassessCareer();
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium ember-btn-secondary whitespace-nowrap"
                    >
                      Retry
                    </button>
                    {!effectiveDemoMode && (
                      <button
                        type="button"
                        onClick={() => {
                          setPreferDemoMode(true);
                          if (lastSyncOptionsRef.current) {
                            void runCareerReassessment({
                              ...lastSyncOptionsRef.current,
                              overrideDemoMode: true,
                            });
                          } else {
                            void runCareerReassessment({
                              targetOverride: activeTarget,
                              profileOverride: state.profile ?? undefined,
                              includeDiscovery: isDiscoveryOutdated,
                              overrideDemoMode: true,
                            });
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold ember-btn-primary whitespace-nowrap"
                      >
                        Use Demo Mode
                      </button>
                    )}
                  </>
                )}

                {hasStaleModules && syncFeedback.status !== "syncing" && (
                  <button
                    type="button"
                    onClick={handleReassessCareer}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ember-btn-primary whitespace-nowrap"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Reassess Career</span>
                  </button>
                )}

                {(syncFeedback.status === "success" ||
                  syncFeedback.status === "partial" ||
                  syncFeedback.status === "error") && (
                  <button
                    type="button"
                    onClick={() =>
                      setSyncFeedback({ status: "idle", message: null })
                    }
                    aria-label="Dismiss notification"
                    className="p-1 rounded-lg text-[#8D7A70] hover:text-[#FFF1E8] transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          <Suspense fallback={
            <div className="ember-card rounded-xl p-16 text-center space-y-3">
              <RefreshCw className="h-6 w-6 text-[#FF743D] animate-spin mx-auto" />
              <p className="text-sm text-[#B9A69B]">Loading CareerOS module...</p>
            </div>
          }>
            {activeSection === "dashboard" && (
              <DashboardView
                state={state}
                isSyncing={syncFeedback.status === "syncing"}
                onReassessCareer={handleReassessCareer}
                onNavigate={setActiveSection}
                onAddSkill={handleAddSkill}
                onRemoveSkill={handleRemoveSkill}
                onToggleTask={toggleRoadmapTask}
                onEditProfile={() => setEditingProfile(true)}
              />
            )}

            {activeSection === "discovery" && (
              <CareerDiscoveryView
                profile={state.profile}
                assessment={state.discoveryAssessment}
                recommendations={state.careerRecommendations}
                useDemoMode={effectiveDemoMode}
                isStale={isDiscoveryOutdated}
                isSyncing={syncFeedback.status === "syncing"}
                onReassessCareer={handleReassessCareer}
                onSaveAssessment={saveDiscoveryAssessment}
                onSaveRecommendations={setCareerRecommendations}
                onSetTargetCareer={handleSetTargetFromDiscovery}
                onEnableDemoMode={() => setPreferDemoMode(true)}
                onNavigate={setActiveSection}
              />
            )}

            {activeSection === "roadmap" && (
              <RoadmapView
                profile={state.profile}
                milestones={state.roadmap}
                cadenceGoals={state.cadenceGoals}
                useDemoMode={effectiveDemoMode}
                isOutdated={isRoadmapOutdated}
                recordedTarget={state.syncMeta?.roadmapTarget}
                isSyncing={syncFeedback.status === "syncing"}
                onReassessCareer={handleReassessCareer}
                onSaveRoadmap={setRoadmap}
                onToggleTask={toggleRoadmapTask}
                onToggleMilestoneAll={toggleMilestoneAll}
                onAddMilestone={addCustomMilestone}
                onAddTask={addTaskToMilestone}
                onRemoveMilestone={removeMilestone}
                onAddCadenceGoal={addCadenceGoal}
                onToggleCadenceGoal={toggleCadenceGoal}
                onRemoveCadenceGoal={removeCadenceGoal}
                onEnableDemoMode={() => setPreferDemoMode(true)}
              />
            )}

            {activeSection === "skill-gap" && (
              <SkillGapView
                profile={state.profile}
                report={state.skillGapReport}
                learningPlan={state.learningPlan}
                completedDailyKeys={state.completedDailyKeys}
                completedChallengeIds={state.completedChallengeIds}
                useDemoMode={effectiveDemoMode}
                isSkillGapStale={isSkillGapOutdated}
                isLearningPlanStale={isLearningPlanOutdated}
                isSyncing={syncFeedback.status === "syncing"}
                onReassessCareer={handleReassessCareer}
                onSaveReport={setSkillGapReport}
                onSaveLearningPlan={setLearningPlan}
                onToggleDailyLearning={toggleDailyLearning}
                onToggleChallengeComplete={toggleChallengeComplete}
                onSetTargetCareer={handleSetTargetFromSkillGap}
                onSyncDependentModules={handleSyncAfterSkillGap}
                onClearGlobalSyncBanner={handleClearGlobalSyncBanner}
                onMarkSkillLearned={handleAddSkill}
                onEnableDemoMode={() => setPreferDemoMode(true)}
                onNavigate={setActiveSection}
              />
            )}

            {activeSection === "projects" && (
              <ProjectBuilderView
                profile={state.profile}
                skillGapReport={state.skillGapReport}
                projects={state.projects}
                githubChecklist={state.githubChecklist}
                useDemoMode={effectiveDemoMode}
                isOutdated={isProjectsOutdated}
                recordedTarget={state.syncMeta?.projectsTarget}
                isSyncing={syncFeedback.status === "syncing"}
                onReassessCareer={handleReassessCareer}
                onSaveProjects={setProjects}
                onUpdateStatus={updateProjectStatus}
                onUpdateNotes={updateProjectNotes}
                onAddCustomProject={addCustomProject}
                onToggleGithubChecklist={toggleGithubChecklist}
                onEnableDemoMode={() => setPreferDemoMode(true)}
              />
            )}

            {activeSection === "opportunities" && (
              <OpportunitiesView
                profile={state.profile}
                bookmarkedIds={state.bookmarkedOpportunityIds}
                onToggleBookmark={toggleBookmarkOpportunity}
              />
            )}

            {activeSection === "identity" && (
              <IdentityView
                profile={state.profile}
                projects={state.projects}
                draft={state.identityDraft}
                resumeData={state.resumeData}
                interviewHistory={state.interviewFeedbackHistory}
                useDemoMode={effectiveDemoMode}
                isDraftOutdated={isIdentityOutdated}
                recordedTarget={state.syncMeta?.identityTarget}
                onSaveDraft={setIdentityDraft}
                onSaveResumeData={setResumeData}
                onAddInterviewFeedback={addInterviewFeedback}
                onEnableDemoMode={() => setPreferDemoMode(true)}
              />
            )}

            {activeSection === "jobs" && (
              <InternshipsJobsView
                profile={state.profile}
                applications={state.jobApplications}
                onAddApplication={addJobApplication}
                onUpdateStatus={updateJobApplicationStatus}
                onRemoveApplication={removeJobApplication}
              />
            )}

            {activeSection === "agent" && (
              <CareerAgentView
                state={state}
                useDemoMode={effectiveDemoMode}
                hasStaleModules={hasStaleModules}
                isSyncing={syncFeedback.status === "syncing"}
                onReassessCareer={handleReassessCareer}
                onSaveWeeklyPlan={setWeeklyActionPlan}
                onToggleWeeklyItem={toggleWeeklyActionItem}
                onAddMessage={addAgentMessage}
                onClearMessages={clearAgentMessages}
                onEnableDemoMode={() => setPreferDemoMode(true)}
                onNavigate={setActiveSection}
              />
            )}
          </Suspense>
        </main>
      </div>
    </div>
  );
}
