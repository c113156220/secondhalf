import { describe, expect, it } from "vitest";
import { validateCustomAnswer, summarizeValidAnswers } from "@/lib/answer-validation";
import type { PendingAnswer } from "@/lib/store";

function customAnswer(text: string): PendingAnswer {
  return {
    id: crypto.randomUUID(),
    scenarioId: "scenario",
    athleteId: "SH-012",
    athleteName: "匿名運動員",
    title: "自填作答",
    roleTag: "綜合職能",
    question: "你會如何處理？",
    options: [],
    selectedOption: null,
    customAnswer: text,
    answerText: text,
    submittedAt: new Date(0).toISOString(),
    testId: "test",
  };
}

describe("answer validation", () => {
  it("rejects empty, numeric, symbolic, and short custom answers", () => {
    expect(validateCustomAnswer("")).not.toBeNull();
    expect(validateCustomAnswer("123456789012345")).not.toBeNull();
    expect(validateCustomAnswer("!!!!!!!!!........")).not.toBeNull();
    expect(validateCustomAnswer("先確認情況再處理")).not.toBeNull();
  });

  it("accepts a custom answer with at least 15 meaningful characters", () => {
    expect(
      validateCustomAnswer("我會先確認客戶影響範圍，再提出分階段補救方案並同步負責團隊。"),
    ).toBeNull();
  });

  it("requires at least 3 valid answers and 60 percent valid ratio", () => {
    const twoInvalid = [customAnswer("123"), customAnswer("!!!")];
    expect(summarizeValidAnswers(twoInvalid).eligible).toBe(false);

    const mixed = [
      customAnswer("我會先確認客戶影響範圍，再提出分階段補救方案並同步負責團隊。"),
      customAnswer("我會整理共同目標、責任分工與回報時點，降低後續協調風險。"),
      customAnswer("先盤點資源限制，再安排優先順序並向主管回報決策依據。"),
      customAnswer("123"),
      customAnswer("!!!!"),
    ];
    expect(summarizeValidAnswers(mixed).eligible).toBe(true);
  });
});
