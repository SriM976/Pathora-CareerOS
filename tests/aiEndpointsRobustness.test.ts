import { migratePathoraState } from "../src/hooks/usePathoraState";
import {
  discoverCareers,
  analyzeSkillGap,
  generateLearningPlan,
  buildCareerRoadmap,
  suggestProjects,
  generateIdentityCopy,
  evaluateInterviewAnswer,
  generateWeeklyActionPlan,
  askCareerAgent,
} from "../src/services/aiClient";
import type { PathoraState, StudentProfile } from "../src/types/pathora";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

function makeProfile(): StudentProfile {
  return {
    name: "Aarav Mehta",
    educationYear: "3rd Year",
    branch: "Computer Science & Engineering",
    skills: ["TypeScript", "React", "SQL"],
    interests: ["Web Development", "Applied AI"],
    careerGoal: "Land a Full-Stack Engineering internship",
    targetCareer: "Full-Stack Software Engineer",
    onboardedAt: new Date().toISOString(),
  };
}

async function runAiEndpointsRobustnessTests() {
  console.log("=== Running PATHORA AI Endpoints & Robustness Test Suite ===");

  const profile = makeProfile();
  const state: PathoraState = migratePathoraState({ profile });

  // 1. Test Demo Mode Fallback for all 8 AI functions
  {
    const dc = await discoverCareers(profile, true, null);
    assert(dc.source === "demo" && dc.data.length > 0, "discoverCareers demo fallback works");

    const sg = await analyzeSkillGap(profile, "Full-Stack Software Engineer", true);
    assert(sg.source === "demo" && sg.data.missingSkills.length > 0, "analyzeSkillGap demo fallback works");

    const lp = await generateLearningPlan(profile, "Full-Stack Software Engineer", ["TypeScript"], true);
    assert(lp.source === "demo" && lp.data.dailyPlan.length > 0, "generateLearningPlan demo fallback works");

    const rm = await buildCareerRoadmap(profile, "Full-Stack Software Engineer", true);
    assert(rm.source === "demo" && rm.data.length > 0, "buildCareerRoadmap demo fallback works");

    const pr = await suggestProjects(profile, "Full-Stack Software Engineer", ["TypeScript"], true);
    assert(pr.source === "demo" && pr.data.length > 0, "suggestProjects demo fallback works");

    const id = await generateIdentityCopy(profile, [], "Concise", true);
    assert(id.source === "demo" && Boolean(id.data.headline), "generateIdentityCopy demo fallback works");

    const iv = await evaluateInterviewAnswer(profile, "Tell me about a project.", "Built a full stack app", true);
    assert(iv.source === "demo" && iv.data.strengths.length > 0, "evaluateInterviewAnswer demo fallback works");

    const wp = await generateWeeklyActionPlan(state, "Focus on building", true);
    assert(wp.source === "demo" && wp.data.items.length > 0, "generateWeeklyActionPlan demo fallback works");

    const ag = await askCareerAgent(state, "What should I build next?", [], "Full-Stack Software Engineer", true);
    assert(ag.source === "demo" && ag.data.trim().length > 0, "askCareerAgent demo fallback works");

    console.log("✓ All 8 AI service functions tested successfully in Demo Mode");
  }

  // 2. Test Malformed / Missing Fields & Invalid Schema Handling (Fetch Mock)
  {
    const originalFetch = globalThis.fetch;

    // Test quota error handling (429 RESOURCE_EXHAUSTED)
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: "Rate limit reached", code: "AI_QUOTA_ERROR" }), {
        status: 429,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch;

    try {
      await discoverCareers(profile, false, null);
      throw new Error("Should have thrown on quota error");
    } catch (err: unknown) {
      assert(err instanceof Error && err.message.includes("Rate limit"), "Quota error caught correctly");
    }

    // Test invalid schema / empty response fallback behavior
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ careers: null }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch;

    const fallbackRes = await discoverCareers(profile, false, null);
    assert(fallbackRes.source === "demo", "Invalid schema gracefully falls back to demo data");

    globalThis.fetch = originalFetch;
    console.log("✓ API error handling, quota errors, and invalid schema fallbacks verified");
  }

  console.log("=== All AI Endpoints & Robustness Tests Passed Successfully ===");
}

void runAiEndpointsRobustnessTests();
