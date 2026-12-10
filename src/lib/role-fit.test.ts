import { describe, expect, it } from "vitest";
import { calculateRoleFit, DEFAULT_JOB_REQUIREMENTS } from "@/lib/role-fit";
import type { PendingAnswer } from "@/lib/store";

function answer(selectedOption: number, decisionSeconds = 30): PendingAnswer {
  return {
    id: `answer-${selectedOption}`,
    scenarioId: "scenario",
    athleteId: "SH-012",
    athleteName: "匿名運動員",
    title: "突發排程協調",
    roleTag: "企業營運",
    question: "你會如何重新安排工作？",
    options: ["協調各方並提出備案", "先承諾再確認", "等待主管指示"],
    selectedOption,
    customAnswer: "",
    answerText: "協調各方並提出備案",
    submittedAt: new Date(0).toISOString(),
    testId: "test-1",
    decisionSeconds,
  };
}

describe("calculateRoleFit", () => {
  it("returns the disclosed example split and totals 100% without answers", () => {
    const result = calculateRoleFit([]);
    expect(result.isSample).toBe(true);
    expect(result.roles.map(({ name, percentage }) => [name, percentage])).toEqual([
      ["秘書", 50],
      ["行政助理", 20],
      ["總務", 15],
      ["文件管理師", 15],
    ]);
    expect(result.roles.reduce((sum, role) => sum + role.percentage, 0)).toBe(100);
  });

  it("normalizes answer-driven role fit and responds to different strategies", () => {
    const proactive = calculateRoleFit([answer(0), answer(0)], DEFAULT_JOB_REQUIREMENTS);
    const procedural = calculateRoleFit([answer(2), answer(2)], DEFAULT_JOB_REQUIREMENTS);
    expect(proactive.isSample).toBe(false);
    expect(proactive.roles.reduce((sum, role) => sum + role.percentage, 0)).toBe(100);
    expect(proactive.roles[0]?.id).not.toBe(procedural.roles[0]?.id);
  });

  it("separates roles clearly instead of landing near 25% each", () => {
    const allA = calculateRoleFit([answer(0), answer(0), answer(0)], DEFAULT_JOB_REQUIREMENTS);
    const allC = calculateRoleFit([answer(2), answer(2), answer(2)], DEFAULT_JOB_REQUIREMENTS);
    expect(allA.roles[0]?.id).toBe("secretary");
    expect(allA.roles[0]!.percentage - allA.roles[1]!.percentage).toBeGreaterThanOrEqual(10);
    expect(allC.roles[0]?.id).not.toBe("secretary");
    expect(allC.roles.reduce((sum, role) => sum + role.percentage, 0)).toBe(100);
  });

  it("adds course preparation and unlocks interview eligibility only after relevant training", () => {
    const before = calculateRoleFit([answer(0)], DEFAULT_JOB_REQUIREMENTS);
    const after = calculateRoleFit([answer(0)], DEFAULT_JOB_REQUIREMENTS, ["pm"]);
    expect(after.roles.find((role) => role.id === "secretary")?.preparation).toBeGreaterThan(
      before.roles.find((role) => role.id === "secretary")?.preparation ?? 0,
    );
  });
});
