import { migratePathoraState } from "../src/hooks/usePathoraState";
import { askCareerAgent } from "../src/services/aiClient";
import type { PathoraState, StudentProfile } from "../src/types/pathora";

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

function makeProfile(): StudentProfile {
  return {
    name: "Asha Rao",
    educationYear: "3rd Year",
    branch: "Computer Science",
    skills: ["TypeScript", "SQL"],
    interests: ["Systems"],
    careerGoal: "Full-Stack Software Engineer",
    targetCareer: "Full-Stack Software Engineer",
    onboardedAt: "2026-01-10T00:00:00.000Z",
  };
}

async function runAuditRegressionTests() {
  // ---------------------------------------------------------------------------
  // TEST A: Malformed/corrupted localStorage payloads never crash startup
  // ---------------------------------------------------------------------------
  {
    const malformedInputs: unknown[] = [
      null,
      undefined,
      "corrupted-string",
      12345,
      [],
      { profile: "not-an-object", roadmap: "bad", projects: 99 },
      { profile: { name: "Incomplete" } }, // missing branch/careerGoal/skills
      {
        profile: {
          name: "Riya",
          branch: "CS",
          careerGoal: "Data Analyst",
          skills: "SQL", // wrong type
          interests: null,
        },
        roadmap: [{ id: "ms-1", title: "Phase 1", tasks: "bad" }, { bad: true }],
        projects: [{ id: "p-1", title: "Demo", targetSkills: null, deliverables: 42 }],
        skillGapReport: { targetCareer: "Data Analyst" }, // missing arrays
        learningPlan: { targetCareer: "Data Analyst" }, // missing arrays
        weeklyActionPlan: { nextBestAction: null, items: "bad" },
        identityDraft: { headline: 123 },
        syncMeta: "corrupted-meta",
      },
    ];

    for (let i = 0; i < malformedInputs.length; i++) {
      const migrated = migratePathoraState(malformedInputs[i]);
      assert(Array.isArray(migrated.roadmap), `Case ${i}: roadmap is array`);
      assert(Array.isArray(migrated.projects), `Case ${i}: projects is array`);
      assert(
        Array.isArray(migrated.completedChallengeIds),
        `Case ${i}: completedChallengeIds is array`
      );
      if (migrated.profile) {
        assert(
          Array.isArray(migrated.profile.skills),
          `Case ${i}: profile.skills is array`
        );
        assert(
          Array.isArray(migrated.profile.interests),
          `Case ${i}: profile.interests is array`
        );
      }
      if (migrated.roadmap.length > 0) {
        assert(
          migrated.roadmap.every((m) => Array.isArray(m.tasks)),
          `Case ${i}: every roadmap milestone has tasks array`
        );
      }
      if (migrated.projects.length > 0) {
        assert(
          migrated.projects.every(
            (p) =>
              Array.isArray(p.targetSkills) && Array.isArray(p.deliverables)
          ),
          `Case ${i}: every project has string arrays`
        );
      }
    }
  }

  // ---------------------------------------------------------------------------
  // TEST B: Empty / invalid /api/ai/agent response falls back honestly to Demo
  // ---------------------------------------------------------------------------
  {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ reply: "   " }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch;

    try {
      const state: PathoraState = migratePathoraState({
        profile: makeProfile(),
      });
      const res = await askCareerAgent(
        state,
        "What should I focus on this week?",
        [],
        "Target Career: Full-Stack Software Engineer",
        false
      );
      assertEqual(
        res.source,
        "demo",
        "Blank agent reply falls back explicitly to Demo Mode"
      );
      assert(
        typeof res.notice === "string" && res.notice.includes("Demo Mode"),
        "Demo fallback includes explicit notice"
      );
      assert(res.data.trim().length > 0, "Fallback reply is non-empty");
    } finally {
      globalThis.fetch = originalFetch;
    }
  }

  console.log("All audit security & integrity regression tests passed.");
}

void runAuditRegressionTests();
