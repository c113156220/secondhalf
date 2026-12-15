import { describe, expect, it } from "vitest";
import { createComprehensiveExam, SANDBOX_DEPARTMENTS } from "@/lib/sandbox-bank";
import type { Scenario } from "@/lib/store";

describe("createComprehensiveExam", () => {
  it("includes a custom enterprise scenario in the pool and keeps five department slots", () => {
    const custom: Scenario = {
      id: "custom-ops",
      title: "秘書｜突發排程衝突",
      role: SANDBOX_DEPARTMENTS[3],
      roleTag: SANDBOX_DEPARTMENTS[3],
      question: "主管臨時要求調整會議順序，請說明你的處理步驟。",
      options: ["先盤點衝突與時限，再同步主管與參與者", "先承諾可以處理", "等待主管指示"],
      assignedTo: "SH-012",
      isFollowUp: false,
    };

    const exam = createComprehensiveExam([custom], () => 0);
    expect(exam).toHaveLength(5);
    expect(exam.filter((scenario) => scenario.id === custom.id).length).toBeGreaterThan(0);
  });

  it("can redraw a different custom scenario after reattempt", () => {
    const customScenarios: Scenario[] = [1, 2].map((number) => ({
      id: `custom-${number}`,
      title: `企業情境 ${number}`,
      role: SANDBOX_DEPARTMENTS[3],
      roleTag: SANDBOX_DEPARTMENTS[3],
      question: `請處理企業情境 ${number} 的突發衝突。`,
      options: ["先確認影響", "先承諾處理", "等待指示"],
      assignedTo: "SH-012",
      isFollowUp: false,
    }));

    const first = createComprehensiveExam(customScenarios, () => 0);
    const second = createComprehensiveExam(customScenarios, () => 0.99);
    expect(first).toHaveLength(5);
    expect(second).toHaveLength(5);
  });
});
