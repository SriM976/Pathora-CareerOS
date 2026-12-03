import {
  generateDemoIdentity,
  generateDemoLearningPlan,
  generateDemoRoadmap,
  generateDemoSkillGap,
  generateDemoWeeklyPlan,
  mergeRoadmapPreservingProgress,
  SAMPLE_OPPORTUNITIES,
  SAMPLE_ROLE_ARCHETYPES,
  skillsMatch,
} from "../src/data/demoEngine";
import {
  computeSyncFeedback,
  deriveSyncMeta,
  migratePathoraState,
  reduceSyncedModules,
} from "../src/hooks/usePathoraState";
import {
  generateLearningPlan,
  makeStableChallengeId,
  suggestProjects,
} from "../src/services/aiClient";
import type {
  PathoraState,
  RoadmapMilestone,
  StudentProfile,
  WeeklyActionPlan,
} from "../src/types/pathora";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

function assertEqual<T>(actual: T, expected: T, message: string): void {
  if (actual !== expected) {
    throw new Error(
      `Assertion failed (${message}): expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
    );
  }
}

function makeBaseProfile(overrides: Partial<StudentProfile> = {}): StudentProfile {
  return {
    name: "Asha Rao",
    educationYear: "3rd Year",
    branch: "Computer Science",
    skills: ["TypeScript", "React"],
    interests: ["Web Systems", "Developer Tools"],
    careerGoal: "Build reliable web products",
    targetCareer: "Full-Stack Software Engineer",
    onboardedAt: "2026-01-10T00:00:00.000Z",
    ...overrides,
  };
}

async function runTests() {
  // ---------------------------------------------------------------------------
  // TEST 1: Reassess Career clears stale Identity & Weekly Plan flags,
  //         preserves checked Weekly Action Plan items, and never emits
  //         global success when any module fails or remains outdated.
  // ---------------------------------------------------------------------------
  {
    const profile = makeBaseProfile();
    const gap = generateDemoSkillGap(profile, profile.targetCareer);
    const plan = generateDemoLearningPlan(
      profile,
      profile.targetCareer,
      gap.missingSkills.map((m) => m.name)
    );
    const roadmap = generateDemoRoadmap(profile, profile.targetCareer);
    const identity = generateDemoIdentity(profile, [], "Concise");
    const baseState = migratePathoraState({
      profile,
      skillGapReport: gap,
      learningPlan: plan,
      roadmap,
      identityDraft: identity,
      syncMeta: {
        skillGapTarget: profile.targetCareer,
        learningPlanTarget: profile.targetCareer,
        roadmapTarget: profile.targetCareer,
        identityTarget: "Data Analyst & Business Intelligence",
        staleModules: {
          discovery: false,
          skillGap: true,
          learningPlan: true,
          roadmap: true,
          projects: true,
          identity: true,
          weeklyPlan: true,
        },
      },
    });

    const initialWeekly = generateDemoWeeklyPlan(baseState);
    initialWeekly.items[0].completed = true;
    const customCheckedTask = {
      id: "wp-custom-checked",
      dayOrBlock: "Bonus · Custom",
      task: "Review alumni portfolio feedback notes",
      linkedModule: "identity" as const,
      completed: true,
    };
    initialWeekly.items.push(customCheckedTask);
    baseState.weeklyActionPlan = initialWeekly;

    const freshWeekly: WeeklyActionPlan = generateDemoWeeklyPlan(baseState);
    const freshIdentity = generateDemoIdentity(profile, [], "Technical");

    const syncedState = reduceSyncedModules(baseState, {
      targetCareer: profile.targetCareer,
      skillGapReport: gap,
      learningPlan: plan,
      roadmap,
      projects: [],
      identityDraft: freshIdentity,
      weeklyActionPlan: freshWeekly,
    });

    assertEqual(
      syncedState.syncMeta?.staleModules.identity,
      false,
      "Identity stale flag cleared after reassessment"
    );
    assertEqual(
      syncedState.syncMeta?.staleModules.weeklyPlan,
      false,
      "Weekly Plan stale flag cleared after reassessment"
    );
    assertEqual(
      syncedState.syncMeta?.identityTarget,
      profile.targetCareer,
      "identityTarget updated to reassessed career"
    );
    assert(
      syncedState.weeklyActionPlan?.items.some(
        (i) => i.task === initialWeekly.items[0].task && i.completed
      ),
      "Checked standard weekly item remains checked after reassessment"
    );
    assert(
      syncedState.weeklyActionPlan?.items.some(
        (i) => i.task === customCheckedTask.task && i.completed
      ),
      "Checked extra weekly item is preserved after reassessment"
    );

    const completeFeedback = computeSyncFeedback({
      nextState: syncedState,
      targetCareer: profile.targetCareer,
      syncedLabels: [
        "Skill Gap Analysis",
        "Learn & Upskill",
        "Roadmap",
        "Project Builder",
        "Professional Identity",
        "AI Career Agent Plan",
      ],
      failedLabels: [],
    });
    assertEqual(
      completeFeedback.status,
      "success",
      "Global status is success when all stale modules are resolved"
    );

    // Partial sync: Discovery remained outdated and wasn't regenerated
    const partialState: PathoraState = {
      ...syncedState,
      careerRecommendations: [
        {
          id: "c1",
          title: "Full-Stack Software Engineer",
          matchSummary: "Strong",
          whyItSuitsYou: "Fit",
          dayInLife: "Code",
          requiredSkills: ["TypeScript"],
          entryRoles: ["SWE"],
          growthOutlook: "High",
        },
      ],
      syncMeta: {
        ...syncedState.syncMeta!,
        staleModules: {
          ...syncedState.syncMeta!.staleModules,
          discovery: true,
        },
      },
    };

    const partialFeedback = computeSyncFeedback({
      nextState: partialState,
      targetCareer: profile.targetCareer,
      syncedLabels: ["Skill Gap Analysis", "Roadmap"],
      failedLabels: [],
    });
    assertEqual(
      partialFeedback.status,
      "partial",
      "Global status must be partial (never success) when Discover Paths remains stale"
    );
    assert(
      partialFeedback.message?.includes("Discover Paths"),
      "Partial feedback explicitly names remaining outdated module"
    );

    // Failed Identity regeneration leaves Identity flagged and prevents success
    const identityFailedState = reduceSyncedModules(baseState, {
      targetCareer: profile.targetCareer,
      skillGapReport: gap,
      learningPlan: plan,
      roadmap,
      projects: [],
      weeklyActionPlan: freshWeekly,
    });
    assertEqual(
      identityFailedState.syncMeta?.staleModules.identity,
      true,
      "Identity stays marked stale when identityDraft was not regenerated"
    );
    const errorFeedback = computeSyncFeedback({
      nextState: identityFailedState,
      targetCareer: profile.targetCareer,
      syncedLabels: ["Skill Gap Analysis", "Roadmap"],
      failedLabels: ["Professional Identity"],
    });
    assertEqual(
      errorFeedback.status,
      "error",
      "Global status reports error when a dependent module fails"
    );
  }

  // ---------------------------------------------------------------------------
  // TEST 2: Coordinated Skill Gap -> Project Builder uses latest missing skills
  // ---------------------------------------------------------------------------
  {
    const originalFetch = globalThis.fetch;
    const capturedProjectBodies: Array<{ missingSkills: string[]; targetCareer: string }> = [];

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/ai/projects" && init?.body) {
        const parsed = JSON.parse(String(init.body)) as {
          profile: StudentProfile;
          missingSkills: string[];
        };
        capturedProjectBodies.push({
          missingSkills: parsed.missingSkills,
          targetCareer: parsed.profile.targetCareer,
        });
        return new Response(
          JSON.stringify({
            projects: [
              {
                title: "KPI Cohort Explorer",
                problemStatement: "Track conversion drop-offs",
                summary: "SQL and Python BI dashboard",
                objectives: ["Build clean funnel queries"],
                difficulty: "Intermediate",
                estimatedTime: "2 weeks",
                targetSkills: parsed.missingSkills,
                deliverables: ["SQL scripts", "Dashboard"],
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      throw new Error(`Unexpected fetch URL in TEST 2: ${url}`);
    }) as typeof fetch;

    try {
      const profile = makeBaseProfile({
        targetCareer: "Data Analyst & Business Intelligence",
      });
      // Compute fresh skill gap for new role rather than stale SWE missingSkills
      const freshGap = generateDemoSkillGap(profile, profile.targetCareer);
      const freshMissing = freshGap.missingSkills.map((m) => m.name);
      assert(
        freshMissing.some((s) => s.toLowerCase().includes("sql")),
        "Fresh Data Analyst gap includes SQL"
      );

      const projectsRes = await suggestProjects(
        profile,
        profile.targetCareer,
        freshMissing,
        false
      );

      assertEqual(capturedProjectBodies.length, 1, "Project request sent once");
      assertEqual(
        capturedProjectBodies[0].targetCareer,
        "Data Analyst & Business Intelligence",
        "Project Builder receives updated target career"
      );
      assert(
        capturedProjectBodies[0].missingSkills.join("|") === freshMissing.join("|"),
        "Project Builder receives exact missingSkills from new Skill Gap report"
      );
      assertEqual(
        projectsRes.data[0].title,
        "KPI Cohort Explorer",
        "Project suggestion returned cleanly"
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  }

  // ---------------------------------------------------------------------------
  // TEST 3: Token-safe skill matching in Opportunities & Internships/Jobs
  // ---------------------------------------------------------------------------
  {
    const shortSkills = ["C", "R"];
    assert(!skillsMatch("C", "React"), "C must not match React");
    assert(!skillsMatch("C", "CSS"), "C must not match CSS");
    assert(
      !skillsMatch("C", "Accessibility (WCAG)"),
      "C must not match Accessibility (WCAG)"
    );
    assert(!skillsMatch("R", "React"), "R must not match React");
    assert(!skillsMatch("R", "User Research"), "R must not match User Research");
    assert(skillsMatch("R", "Python or R"), "R must match Python or R");
    assert(skillsMatch("C", "C / C++"), "C must match C / C++");

    const oppMatches = SAMPLE_OPPORTUNITIES.map((opp) => ({
      id: opp.id,
      count: opp.focusSkills.filter((fs) =>
        shortSkills.some((ps) => skillsMatch(ps, fs))
      ).length,
    }));
    for (const m of oppMatches) {
      assertEqual(
        m.count,
        0,
        `Opportunity ${m.id} should have 0 matches for ["C", "R"]`
      );
    }

    const dataInternRole = SAMPLE_ROLE_ARCHETYPES.find(
      (r) => r.id === "role-da-intern"
    )!;
    const sweInternRole = SAMPLE_ROLE_ARCHETYPES.find(
      (r) => r.id === "role-swe-intern"
    )!;
    const uxInternRole = SAMPLE_ROLE_ARCHETYPES.find(
      (r) => r.id === "role-ux-intern"
    )!;

    const sweMatched = sweInternRole.requiredSkills.filter((req) =>
      shortSkills.some((s) => skillsMatch(s, req))
    );
    const uxMatched = uxInternRole.requiredSkills.filter((req) =>
      shortSkills.some((s) => skillsMatch(s, req))
    );
    const daMatched = dataInternRole.requiredSkills.filter((req) =>
      shortSkills.some((s) => skillsMatch(s, req))
    );

    assertEqual(sweMatched.length, 0, "SWE Intern matches 0 for [C, R]");
    assertEqual(uxMatched.length, 0, "UX Intern matches 0 for [C, R]");
    assert(
      daMatched.length === 1 && daMatched[0] === "Python or R",
      "Data Intern matches only 'Python or R' for [C, R]"
    );
  }

  // ---------------------------------------------------------------------------
  // TEST 4: Stable Live AI coding challenge IDs preserve solved state
  // ---------------------------------------------------------------------------
  {
    const originalFetch = globalThis.fetch;
    const sampleLiveBundle = {
      bundle: {
        dailyPlan: [
          {
            day: "Day 1",
            focusTopic: "REST Pagination",
            duration: "45 mins",
            activity: "Build cursor pagination",
          },
        ],
        resources: [
          {
            title: "REST API Guide",
            provider: "MDN",
            format: "Guide",
            cost: "Free",
            skillTag: "REST APIs",
            summary: "HTTP pagination patterns",
          },
        ],
        challenges: [
          {
            title: "Build Cursor Paginated Endpoint",
            difficulty: "Intermediate",
            skillTag: "REST APIs",
            prompt: "Implement cursor-based pagination.",
            hint: "Encode the last seen ID.",
            expectedOutcome: "Deterministic pages.",
          },
        ],
      },
    };

    globalThis.fetch = (async () =>
      new Response(JSON.stringify(sampleLiveBundle), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch;

    try {
      const profile = makeBaseProfile();
      const first = await generateLearningPlan(
        profile,
        profile.targetCareer,
        ["REST APIs"],
        false
      );
      const second = await generateLearningPlan(
        profile,
        profile.targetCareer,
        ["REST APIs"],
        false
      );

      const firstId = first.data.challenges[0].id;
      const secondId = second.data.challenges[0].id;
      const expectedStable = makeStableChallengeId(
        profile.targetCareer,
        "REST APIs",
        "Build Cursor Paginated Endpoint"
      );

      assertEqual(firstId, expectedStable, "Live challenge uses stable hash ID");
      assertEqual(
        firstId,
        secondId,
        "Regenerated Live AI challenge produces identical ID across refreshes"
      );
      assert(
        !/ch-live-\d{12,}/.test(firstId),
        "Live challenge ID does not depend on Date.now() timestamp"
      );

      // Legacy timestamped solved challenge migration
      const legacyChallenge = {
        ...first.data.challenges[0],
        id: "ch-live-1710000000000-0",
      };
      const migratedRefresh = await generateLearningPlan(
        profile,
        profile.targetCareer,
        ["REST APIs"],
        false,
        [legacyChallenge]
      );
      assertEqual(
        migratedRefresh.data.challenges[0].id,
        "ch-live-1710000000000-0",
        "Matching previous challenge preserves pre-existing solved legacy ID"
      );

      // Existing demo challenge ID behavior preserved
      const demoPlan = generateDemoLearningPlan(
        profile,
        "Full-Stack Software Engineer",
        ["SQL"]
      );
      assert(
        demoPlan.challenges.every((c) => c.id.startsWith("ch-fs-")),
        "Demo challenge static IDs preserved"
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  }

  // ---------------------------------------------------------------------------
  // TEST 5: Legacy localStorage roadmaps lacking syncMeta.roadmapTarget
  //         safely preserve custom tasks, custom milestones & completed progress
  // ---------------------------------------------------------------------------
  {
    const profile = makeBaseProfile();
    const legacyRoadmap: RoadmapMilestone[] = [
      {
        id: "ms-legacy-1",
        title: "Core TypeScript & React Fluency",
        duration: "Weeks 1–2",
        horizon: "Short-Term",
        summary: "Solidify core frontend skills",
        tasks: [
          {
            id: "task-l-0-0",
            label: "Master strict TypeScript generics",
            kind: "learning",
            completed: true,
          },
          {
            id: "task-add-1700000001",
            label: "Student custom uncompleted task",
            kind: "exercise",
            completed: false,
          },
        ],
      },
      {
        id: "ms-legacy-renamed",
        title: "Legacy Completed Foundation",
        duration: "Weeks 2–3",
        horizon: "Short-Term",
        summary: "Earlier milestone summary",
        tasks: [
          {
            id: "task-l-1-0",
            label: "Completed setup step",
            kind: "learning",
            completed: true,
          },
          {
            id: "task-add-1700000002",
            label: "Uncompleted custom task on renamed milestone",
            kind: "exercise",
            completed: false,
          },
        ],
      },
      {
        id: "ms-custom-1700000003",
        title: "Student Custom Milestone",
        duration: "Self-paced",
        horizon: "Short-Term",
        summary: "Custom project prep",
        isCustom: true,
        tasks: [
          {
            id: "task-custom-1700000003",
            label: "Ship README walkthrough",
            kind: "exercise",
            completed: false,
          },
        ],
      },
    ];

    // Case A: Legacy storage without syncMeta at all
    const legacyParsedNoMeta: Partial<PathoraState> = {
      profile,
      roadmap: legacyRoadmap,
      skillGapReport: null,
    };
    const migrated = migratePathoraState(legacyParsedNoMeta);
    assertEqual(
      migrated.syncMeta?.roadmapTarget,
      profile.targetCareer,
      "Legacy state without syncMeta infers roadmapTarget for current career"
    );
    assert(
      !migrated.syncMeta?.staleModules.roadmap,
      "Legacy state without target mismatch does not falsely mark roadmap stale"
    );

    // Reassess same career -> preserves custom tasks, custom milestones, completed tasks, and original summary
    const freshRoadmap = generateDemoRoadmap(profile, profile.targetCareer);
    const reassessed = reduceSyncedModules(migrated, {
      targetCareer: profile.targetCareer,
      roadmap: freshRoadmap,
    });

    const coreMs = reassessed.roadmap.find(
      (m) => m.title === "Core TypeScript & React Fluency"
    );
    assert(Boolean(coreMs), "Matched milestone present");
    assert(
      coreMs!.tasks.some(
        (t) => t.id === "task-add-1700000001" && t.completed === false
      ),
      "Uncompleted student-added custom task preserved on matched milestone"
    );

    const renamedMs = reassessed.roadmap.find(
      (m) => m.title === "Legacy Completed Foundation"
    );
    assert(Boolean(renamedMs), "Renamed milestone preserved on same-career reassessment");
    assertEqual(
      renamedMs!.summary,
      "Earlier milestone summary",
      "Same-career reassessment does not rewrite milestone summary as changed-career progress"
    );
    assert(
      renamedMs!.tasks.some((t) => t.id === "task-add-1700000002"),
      "Uncompleted custom task preserved on renamed milestone"
    );
    assert(
      reassessed.roadmap.some((m) => m.id === "ms-custom-1700000003" && m.isCustom),
      "Custom milestone preserved"
    );

    // Case B: Direct state lacking roadmapTarget (without migration) still treated as same career unless flagged stale
    const unmigratedNoTarget: PathoraState = {
      ...migrated,
      syncMeta: { staleModules: {} },
    };
    const directReassessed = reduceSyncedModules(unmigratedNoTarget, {
      targetCareer: profile.targetCareer,
      roadmap: freshRoadmap,
    });
    assert(
      directReassessed.roadmap.some(
        (m) =>
          m.title === "Core TypeScript & React Fluency" &&
          m.tasks.some((t) => t.id === "task-add-1700000001")
      ),
      "Missing roadmapTarget alone does not trigger cross-career wipe"
    );

    // Case C: Genuine legacy mismatch (skillGapReport is for a different target)
    const mismatchedMeta = deriveSyncMeta({
      profile: makeBaseProfile({ targetCareer: "Data Analyst & Business Intelligence" }),
      skillGapReport: generateDemoSkillGap(profile, "Full-Stack Software Engineer"),
      roadmap: legacyRoadmap,
    });
    assertEqual(
      mismatchedMeta.roadmapTarget,
      "Full-Stack Software Engineer",
      "Genuine legacy mismatch infers prior roadmapTarget"
    );
    assertEqual(
      mismatchedMeta.staleModules.roadmap,
      true,
      "Genuine legacy mismatch flags roadmap stale"
    );

    // Case D: Explicit merge helper check for custom-task-only uncompleted milestone on same career
    const customTaskOnlyMs: RoadmapMilestone = {
      id: "ms-custom-tasks-only",
      title: "Earlier Sprint Module",
      duration: "Week 4",
      summary: "Keep my custom exercises",
      tasks: [
        {
          id: "task-add-999",
          label: "My custom exercise",
          kind: "exercise",
          completed: false,
        },
      ],
    };
    const mergedDirect = mergeRoadmapPreservingProgress(
      [customTaskOnlyMs],
      freshRoadmap,
      true
    );
    assert(
      mergedDirect.some((m) => m.id === "ms-custom-tasks-only"),
      "Milestone with uncompleted custom tasks preserved on same-career merge"
    );
  }

  console.log("All 5 stabilization regression test suites passed.");
}

void runTests();
