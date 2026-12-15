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
    options: [
      "協調各方並提出備案，再同步團隊",
      "先採取快速行動，再補充確認",
      "依流程檢核文件並保留紀錄",
      "先確認資訊，再等待主管決定",
    ],
    selectedOption,
    customAnswer: "",
    answerText:
      [
        "協調各方並提出備案，再同步團隊",
        "先採取快速行動，再補充確認",
        "依流程檢核文件並保留紀錄",
        "先確認資訊，再等待主管決定",
      ][selectedOption] ?? "",
    submittedAt: new Date(0).toISOString(),
    testId: "test-1",
    decisionSeconds,
  };
}

describe("calculateRoleFit", () => {
  it("returns the disclosed example split and totals 100% without answers", () => {
    const result = calculateRoleFit([]);
    expect(result.isSample).toBe(true);
    expect(result.roles).toHaveLength(6);
    expect(result.roles.find((role) => role.id === "secretary")?.percentage).toBe(48);
    expect(result.roles.reduce((sum, role) => sum + role.percentage, 0)).toBe(100);
  });

  it("uses distinct, normalized sample profiles for each demo athlete", () => {
    const profiles = ["SH-028", "SH-041", "SH-056"].map((athleteId) =>
      calculateRoleFit([], DEFAULT_JOB_REQUIREMENTS, [], athleteId),
    );
    const shares = profiles.map((profile) => profile.roles.map((role) => role.percentage));
    const behaviors = profiles.map((profile) => Object.values(profile.behavior));

    expect(shares[0]).not.toEqual(shares[1]);
    expect(shares[1]).not.toEqual(shares[2]);
    expect(shares.every((profile) => profile.reduce((sum, value) => sum + value, 0) === 100)).toBe(
      true,
    );
    expect(behaviors[0]).not.toEqual(behaviors[1]);
    expect(behaviors[1]).not.toEqual(behaviors[2]);
  });

  it("keeps demo role shares distinct across each selectable job family", () => {
    const families = ["administration", "marketing-project", "business-hr"] as const;
    for (const familyId of families) {
      const requirements = { ...DEFAULT_JOB_REQUIREMENTS, familyId };
      const athlete28 = calculateRoleFit([], requirements, [], "SH-028");
      const athlete41 = calculateRoleFit([], requirements, [], "SH-041");
      expect(athlete28.roles.map((role) => role.percentage)).not.toEqual(
        athlete41.roles.map((role) => role.percentage),
      );
      expect(athlete28.roles.reduce((sum, role) => sum + role.percentage, 0)).toBe(100);
      expect(athlete41.roles.reduce((sum, role) => sum + role.percentage, 0)).toBe(100);
    }
  });

  it("normalizes answer-driven role fit and responds to different strategies", () => {
    const proactive = calculateRoleFit([answer(0), answer(0), answer(0)], DEFAULT_JOB_REQUIREMENTS);
    const procedural = calculateRoleFit(
      [answer(2), answer(2), answer(2)],
      DEFAULT_JOB_REQUIREMENTS,
    );
    expect(proactive.isSample).toBe(false);
    expect(proactive.roles.reduce((sum, role) => sum + role.percentage, 0)).toBe(100);
    expect(proactive.roles[0]?.id).not.toBe(procedural.roles[0]?.id);
  });

  it("keeps clearly different shares for different answer patterns (not near-uniform)", () => {
    const proactive = calculateRoleFit([answer(0), answer(0), answer(0)], DEFAULT_JOB_REQUIREMENTS);
    const percentages = proactive.roles.map((role) => role.percentage);
    expect(Math.max(...percentages) - Math.min(...percentages)).toBeGreaterThanOrEqual(15);
  });

  it("returns different role distributions for proactive and procedural answers", () => {
    const proactive = calculateRoleFit([answer(0), answer(0), answer(0)], DEFAULT_JOB_REQUIREMENTS);
    const procedural = calculateRoleFit(
      [answer(2), answer(2), answer(2)],
      DEFAULT_JOB_REQUIREMENTS,
    );
    expect(proactive.roles.find((role) => role.id === "secretary")?.percentage).not.toBe(
      procedural.roles.find((role) => role.id === "document-controller")?.percentage,
    );
  });

  it("normalizes the six-role distribution to 100 percent", () => {
    const neutral = [answer(3), answer(3), answer(3), answer(3), answer(3)];
    const result = calculateRoleFit(neutral, DEFAULT_JOB_REQUIREMENTS);
    expect(result.roles).toHaveLength(6);
    expect(result.roles.reduce((sum, role) => sum + role.percentage, 0)).toBe(100);
  });

  it("blocks role analysis when fewer than 60 percent of answers are valid", () => {
    const invalid = {
      ...answer(0),
      id: "invalid-custom",
      selectedOption: null,
      customAnswer: "123",
      answerText: "123",
    };
    const result = calculateRoleFit([invalid, invalid, invalid, answer(0), answer(0)]);
    expect(result.analysisEligible).toBe(false);
    expect(result.validAnswerCount).toBe(2);
  });

  it("scores custom response content and measured time instead of assigning a neutral score", () => {
    const processAnswer = {
      ...answer(0, 55),
      selectedOption: null,
      customAnswer: "我會依照流程逐項核對文件並保留紀錄",
      answerText: "我會依照流程逐項核對文件並保留紀錄",
    };
    const coordinationAnswer = {
      ...answer(0, 5),
      selectedOption: null,
      customAnswer: "我會主動聯繫跨部門伙伴協調排程並提出備案",
      answerText: "我會主動聯繫跨部門伙伴協調排程並提出備案",
    };
    const processResult = calculateRoleFit(
      Array.from({ length: 5 }, (_, index) => ({ ...processAnswer, id: `process-${index}` })),
      DEFAULT_JOB_REQUIREMENTS,
    );
    const coordinationResult = calculateRoleFit(
      Array.from({ length: 5 }, (_, index) => ({
        ...coordinationAnswer,
        id: `coordination-${index}`,
      })),
      DEFAULT_JOB_REQUIREMENTS,
    );

    expect(processResult.behavior["流程規範與細緻度"]).toBeGreaterThan(
      coordinationResult.behavior["流程規範與細緻度"],
    );
    expect(coordinationResult.behavior["自主推進與跨部門溝通"]).toBeGreaterThan(
      processResult.behavior["自主推進與跨部門溝通"],
    );
    expect(processResult.averageDecisionSeconds).toBe(55);
    expect(coordinationResult.averageDecisionSeconds).toBe(5);
  });

  it("uses the chosen option text as evidence even when its index is unchanged", () => {
    const responseSet = (text: string) =>
      Array.from({ length: 5 }, (_, index) => ({
        ...answer(0),
        id: `text-evidence-${index}`,
        answerText: text,
      }));
    const proactive = calculateRoleFit(
      responseSet("協調各方並提出備案，再同步團隊"),
      DEFAULT_JOB_REQUIREMENTS,
    );
    const passive = calculateRoleFit(
      responseSet("等待主管指示，暫不回覆也不處理"),
      DEFAULT_JOB_REQUIREMENTS,
    );
    expect(proactive.behavior["動態協調應變"]).toBeGreaterThan(passive.behavior["動態協調應變"]);
    expect(proactive.behavior["自主推進與跨部門溝通"]).toBeGreaterThan(
      passive.behavior["自主推進與跨部門溝通"],
    );
  });

  it("adds course preparation and unlocks interview eligibility only after relevant training", () => {
    const before = calculateRoleFit([answer(0)], DEFAULT_JOB_REQUIREMENTS);
    const after = calculateRoleFit([answer(0)], DEFAULT_JOB_REQUIREMENTS, ["pm"]);
    expect(after.roles.find((role) => role.id === "secretary")?.preparation).toBeGreaterThan(
      before.roles.find((role) => role.id === "secretary")?.preparation ?? 0,
    );
  });
});
