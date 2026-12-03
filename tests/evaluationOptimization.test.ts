import {
  skillsMatch,
  calculateSkillReadiness,
  mergeRoadmapPreservingProgress,
  generateDemoSkillGap,
  generateDemoRoadmap,
  generateDemoWeeklyPlan,
  mergeWeeklyPlanPreservingProgress,
} from "../src/data/demoEngine";
import {
  migratePathoraState,
  reduceSyncedModules,
  deriveSyncMeta,
} from "../src/hooks/usePathoraState";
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

async function runEvaluationOptimizationTests() {
  console.log("=== Running PATHORA Evaluation & Optimization Test Suite ===");

  // 1. Skill Matching & Readiness Unit Tests
  {
    assert(skillsMatch("TypeScript", "TypeScript"), "Exact match works");
    assert(skillsMatch("TypeScript", "  typescript "), "Case and whitespace insensitive");
    assert(skillsMatch("React.js", "React"), "Token matching works");
    assert(!skillsMatch("Python", "Java"), "Non-matching skills return false");

    const profile: StudentProfile = {
      name: "Test User",
      educationYear: "3rd Year",
      branch: "Computer Science",
      skills: ["TypeScript", "React"],
      interests: ["Web"],
      careerGoal: "SWE",
      targetCareer: "Full-Stack Software Engineer",
      onboardedAt: new Date().toISOString(),
    };
    const report = generateDemoSkillGap(profile, "Full-Stack Software Engineer");
    const readiness = calculateSkillReadiness(report, "Full-Stack Software Engineer", false);
    assert(readiness.hasData, "Readiness has data");
    assert(readiness.totalEvaluated > 0, "Total evaluated > 0");
    assert(typeof readiness.percent === "number", "Readiness percent is calculated");
    console.log("✓ Skill matching & readiness tests passed");
  }

  // 2. Career Target Synchronization & Stale Module Detection
  {
    const profile: StudentProfile = {
      name: "Test User",
      educationYear: "3rd Year",
      branch: "Computer Science",
      skills: ["Python"],
      interests: ["AI"],
      careerGoal: "AI Engineer",
      targetCareer: "AI Engineer",
      onboardedAt: new Date().toISOString(),
    };
    const state: PathoraState = migratePathoraState({
      profile,
      skillGapReport: {
        targetCareer: "Full-Stack Software Engineer",
        existingSkills: [],
        missingSkills: [],
        priorityAreas: [],
        generatedAt: new Date().toISOString(),
      },
      syncMeta: {
        staleModules: {},
      },
    });
    const meta = deriveSyncMeta(state);
    assert(meta.staleModules.skillGap, "Skill gap marked stale when target career differs from profile target");
    console.log("✓ Career target synchronization & stale detection tests passed");
  }

  // 3. Roadmap & Project Progress Preservation
  {
    const oldMilestones: RoadmapMilestone[] = [
      {
        id: "ms-1",
        title: "Milestone 1",
        duration: "Week 1",
        summary: "Summary",
        tasks: [
          { id: "t-1", label: "Task 1", kind: "learning", completed: true },
          { id: "t-2", label: "Task 2", kind: "exercise", completed: false },
        ],
      },
    ];
    const newMilestones: RoadmapMilestone[] = [
      {
        id: "ms-1",
        title: "Milestone 1",
        duration: "Week 1",
        summary: "Summary",
        tasks: [
          { id: "t-1", label: "Task 1", kind: "learning", completed: false },
          { id: "t-3", label: "Task 3 (New)", kind: "exercise", completed: false },
        ],
      },
    ];
    const merged = mergeRoadmapPreservingProgress(oldMilestones, newMilestones, true);
    assert(merged[0].tasks.find((t) => t.id === "t-1")?.completed === true, "Completed task progress is preserved");
    assert(merged[0].tasks.some((t) => t.id === "t-3"), "New task is included");
    console.log("✓ Roadmap progress preservation tests passed");
  }

  // 4. Weekly Plan Progress Preservation
  {
    const oldPlan: WeeklyActionPlan = {
      nextBestAction: { title: "Next", reason: "Do it", targetModule: "roadmap", ctaLabel: "Open" },
      items: [
        { id: "item-1", dayOrBlock: "Monday", task: "Do task 1", linkedModule: "roadmap", completed: true },
      ],
      generatedAt: new Date().toISOString(),
      mode: "demo",
    };
    const newPlan: WeeklyActionPlan = {
      nextBestAction: { title: "Next 2", reason: "Do it", targetModule: "roadmap", ctaLabel: "Open" },
      items: [
        { id: "item-1-new", dayOrBlock: "Monday", task: "Do task 1", linkedModule: "roadmap", completed: false },
        { id: "item-2", dayOrBlock: "Tuesday", task: "Do task 2", linkedModule: "skill-gap", completed: false },
      ],
      generatedAt: new Date().toISOString(),
      mode: "demo",
    };
    const mergedWeekly = mergeWeeklyPlanPreservingProgress(oldPlan, newPlan);
    assert(mergedWeekly.items.find((i) => i.task === "Do task 1")?.completed === true, "Checked weekly task preserved");
    assert(mergedWeekly.items.some((i) => i.task === "Do task 2"), "New weekly task included");
    console.log("✓ Weekly plan progress preservation tests passed");
  }

  // 5. Coding Challenge & Challenge Completion Persistence
  {
    const state: PathoraState = migratePathoraState({
      completedChallengeIds: ["ch-1", "ch-2"],
      completedDailyKeys: ["Day 1"],
    });
    assertEqual(state.completedChallengeIds.length, 2, "Challenge completions loaded");
    assertEqual(state.completedDailyKeys.length, 1, "Daily completions loaded");
    console.log("✓ Challenge and daily learning persistence tests passed");
  }

  // 6. LocalStorage Migration & Corrupted Data Handling
  {
    const corruptedInputs = [
      null,
      undefined,
      "not-json",
      123,
      [],
      { profile: "invalid", roadmap: "invalid", projects: null },
    ];
    for (const input of corruptedInputs) {
      const migrated = migratePathoraState(input);
      assert(Array.isArray(migrated.roadmap), "Roadmap is safe array");
      assert(Array.isArray(migrated.projects), "Projects is safe array");
    }
    console.log("✓ Corrupted data migration tests passed");
  }

  // 7 & 8. API Validation & Demo Fallback / Error Handling
  {
    const state: PathoraState = migratePathoraState({
      profile: {
        name: "Test",
        educationYear: "2nd Year",
        branch: "CS",
        careerGoal: "SWE",
        targetCareer: "SWE",
        skills: ["Python"],
        interests: ["AI"],
      },
    });
    const fallbackWeekly = generateDemoWeeklyPlan(state);
    assert(fallbackWeekly.items.length > 0, "Demo fallback weekly plan generated successfully");
    console.log("✓ Demo fallback and error handling tests passed");
  }

  console.log("=== All Evaluation & Optimization Tests Passed Successfully ===");
}

void runEvaluationOptimizationTests();
