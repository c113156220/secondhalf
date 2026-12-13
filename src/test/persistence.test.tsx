import { act, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { StoreProvider, useStore, STORAGE_KEY, initialState, parseStoredState } from "@/lib/store";
import type { PersistedState } from "@/lib/store";
import {
  createComprehensiveExam,
  SANDBOX_DEPARTMENTS,
  SANDBOX_QUESTION_BANK,
  suggestSandboxScore,
} from "@/lib/sandbox-bank";
import {
  generateRequirementScenarios,
} from "@/lib/enterprise-tools";

let current: ReturnType<typeof useStore> | undefined;
function Probe() {
  current = useStore();
  return <div>{current.hydrated ? current.exp : "loading"}</div>;
}
async function mount() {
  const view = render(
    <StoreProvider>
      <Probe />
    </StoreProvider>,
  );
  await waitFor(() => expect(current?.hydrated).toBe(true));
  return view;
}
beforeEach(() => {
  localStorage.clear();
  current = undefined;
});
afterEach(cleanup);
describe("Persistent shared state", () => {
  it("creates a five-question blind test with one question from each department", () => {
    expect(SANDBOX_QUESTION_BANK).toHaveLength(10);
    expect(createComprehensiveExam([], () => 0)).toHaveLength(5);
    expect(createComprehensiveExam([], () => 0).map((question) => question.roleTag)).toEqual(
      SANDBOX_DEPARTMENTS,
    );
  });
  it("suggests a transparent rubric score only for answered built-in questions", () => {
    const answers = SANDBOX_QUESTION_BANK.slice(0, 3).map((scenario, index) => ({
      id: `answer-${index}`,
      scenarioId: scenario.id,
      athleteId: "SH-012",
      athleteName: "王小明",
      title: scenario.title,
      roleTag: scenario.roleTag,
      question: scenario.question,
      options: scenario.options,
      selectedOption: index,
      customAnswer: "",
      answerText: scenario.options[index] ?? "",
      submittedAt: new Date(0).toISOString(),
      testId: "test-1",
    }));
    const suggestion = suggestSandboxScore([
      ...answers,
      {
        ...answers[0]!,
        id: "custom-answer",
        scenarioId: "custom-scenario",
        selectedOption: null,
        answerText: "請 HR 人工審閱這段自填作答。",
      },
    ]);

    expect(suggestion).toMatchObject({
      score: 70,
      scoredCount: 3,
      unscoredCount: 1,
      strongestAnswer: { id: "answer-0" },
      followUpAnswer: { id: "answer-2" },
    });
    expect(suggestion?.comment).toContain("表現亮點");
  });
  it("does not suggest a numeric score when no answer has a built-in rubric", () => {
    expect(suggestSandboxScore([])).toBeNull();
    expect(suggestSandboxScore([{
      id: "custom-answer",
      scenarioId: "custom-scenario",
      athleteId: "SH-012",
      athleteName: "王小明",
      title: "企業自訂情境",
      roleTag: "企業自訂",
      question: "如何處理？",
      options: ["A", "B"],
      selectedOption: 0,
      customAnswer: "",
      answerText: "依狀況補充說明。",
      submittedAt: new Date(0).toISOString(),
      testId: "",
    }])).toBeNull();
  });
  it("generates three requirement-based sandbox questions without inferred skill scores", () => {
    const draft = generateRequirementScenarios("需要抗壓性高、能應付客訴的 B2B 業務", "B2B 業務");
    expect(draft).toHaveLength(3);
    expect(draft[0]?.title).toContain("客訴升級");
    expect(draft.every((scenario) => scenario.question.includes("應付客訴"))).toBe(true);
    expect(draft.every((scenario) => !("scoreWeights" in scenario))).toBe(true);
    const projectDraft = generateRequirementScenarios(
      "需要能控管時程並協調跨部門的專案經理",
      "產品策略與專案運營 (Product Strategy & Project Operations)",
    );
    expect(projectDraft[0]?.title).toContain("產品優先級");
    expect(projectDraft).toHaveLength(3);
    expect(projectDraft.every((scenario) => !scenario.title.includes("Project Operations"))).toBe(true);
  });
  it("falls back safely on malformed storage", () => {
    expect(parseStoredState("invalid")).toEqual(initialState());
    expect(parseStoredState('{"exp":-1}')).toEqual(initialState());
  });
  it("drops legacy estimated capability scores from stored data", () => {
    const legacy = { ...initialState(), radarUnlocked: true };
    const parsed = parseStoredState(JSON.stringify(legacy));
    expect(parsed).not.toHaveProperty("radarUnlocked");
  });
  it("updates the demo athlete name in previously saved answers", () => {
    const legacy = {
      ...initialState(),
      pendingAnswers: [
        {
          id: "saved-answer",
          scenarioId: "scenario",
          athleteId: "SH-012",
          athleteName: "許愷軒",
          title: "情境",
          roleTag: "業務",
          question: "問題？",
          options: ["A", "B"],
          selectedOption: 0,
          customAnswer: "",
          answerText: "A",
          submittedAt: new Date(0).toISOString(),
          testId: "",
        },
      ],
    };
    expect(parseStoredState(JSON.stringify(legacy)).pendingAnswers[0]?.athleteName).toBe("王小明");
  });
  it("restores saved data before any mutation", async () => {
    const saved = { ...initialState(), exp: 999, isFirstVisit: false };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    await mount();
    expect(screen.getByText("999")).toBeInTheDocument();
    expect(current?.isFirstVisit).toBe(false);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}")).toEqual(saved);
  });
  it("retains answers, awards, bookings, requests and scenarios across remount", async () => {
    const view = await mount();
    act(() => {
      current?.setIsFirstVisit(false);
      current?.answerSandbox("pm", 1);
      current?.answerSandbox("pm", 2);
      current?.completeCourse({ id: "course-pm", name: "完訓", icon: "🏆" }, "pm");
      current?.completeCourse({ id: "course-pm", name: "完訓", icon: "🏆" }, "pm");
      current?.bookMentor(1, "10/20 10:00");
      current?.setRequestStatus(1, "granted");
      current?.reviewMentor(1);
      current?.reviewMentor(1);
      current?.addScenario({
        id: "custom",
        title: "專案",
        role: "PM",
        roleTag: "PM",
        question: "如何處理？",
        options: ["A", "B"],
        assignedTo: "SH-012",
        isFollowUp: false,
      });
      current?.selectSandbox("custom");
    });
    view.unmount();
    await mount();
    expect(current?.exp).toBe(940);
    expect(current?.sandbox.answers["pm"]).toBe(1);
    expect(current?.sandbox.tab).toBe("custom");
    expect(current?.bookings[1]).toBe("10/20 10:00");
    expect(current?.requests[0]?.status).toBe("granted");
    expect(current?.passed).toEqual(["pm"]);
    expect(current?.scenarios).toHaveLength(1);
    expect(current?.badges).toHaveLength(7);
    expect(current?.badges.some((badge) => badge.id === "interview-pm")).toBe(true);
    expect(current?.badges.some((badge) => badge.id === "propivot-bronze")).toBe(true);
    expect(current?.courseProgress["pm"]).toBe(100);
  });
  it("syncs authorization from another tab", async () => {
    await mount();
    const next: PersistedState = initialState();
    next.requests = next.requests.map((r) => (r.id === 1 ? { ...r, status: "declined" } : r));
    act(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(
        new StorageEvent("storage", { key: STORAGE_KEY, newValue: JSON.stringify(next) }),
      );
    });
    expect(current?.requests[0]?.status).toBe("declined");
  });
  it("persists and clears the active coach demo account", async () => {
    const view = await mount();
    act(() => current?.setCoachAccount("coach-wang"));
    await waitFor(() => expect(current?.coachAccountId).toBe("coach-wang"));
    view.unmount();
    await mount();
    expect(current?.coachAccountId).toBe("coach-wang");
    act(() => current?.setCoachAccount(null));
    await waitFor(() => expect(current?.coachAccountId).toBeNull());
  });
  it("persists athlete onboarding and awards the project skill badge with course completion", async () => {
    const view = await mount();
    act(() => {
      current?.setAthleteProfile({
        sport: "籃球",
        position: "控球後衛",
        years: 5,
        leadershipYears: 3,
      });
      current?.completeCourse({ id: "course-pm", name: "敏捷專案管理實戰 完訓", icon: "📋" }, "pm");
    });
    await waitFor(() => expect(current?.athleteProfile?.leadershipYears).toBe(3));
    expect(current?.badges.some((badge) => badge.id === "propivot-bronze")).toBe(true);
    view.unmount();
    await mount();
    expect(current?.athleteProfile).toEqual({
      sport: "籃球",
      position: "控球後衛",
      years: 5,
      leadershipYears: 3,
    });
    expect(current?.passed).toContain("pm");
  });
  it("persists nickname, athlete status, age group and resume details", async () => {
    const view = await mount();
    act(() => {
      current?.setAthleteProfile({
        sport: "游泳",
        position: "自由式選手",
        years: 8,
        leadershipYears: 2,
        nickname: "阿泳",
        status: "retired",
        ageGroup: "25-30",
      });
      current?.setResumeDetails({ education: "體育系", experience: "校隊隊長", certificates: "救生員" });
    });
    await waitFor(() => expect(current?.athleteProfile?.nickname).toBe("阿泳"));
    view.unmount();
    await mount();
    expect(current?.athleteProfile?.status).toBe("retired");
    expect(current?.athleteProfile?.ageGroup).toBe("25-30");
    expect(current?.resumeDetails).toEqual({ education: "體育系", experience: "校隊隊長", certificates: "救生員" });
  });
  it("loads saved data that predates the new profile and resume fields", () => {
    const legacy: Record<string, unknown> = {
      ...initialState(),
      athleteProfile: { sport: "籃球", position: "控球後衛", years: 5, leadershipYears: 3 },
    };
    delete legacy.resumeDetails;
    const parsed = parseStoredState(JSON.stringify(legacy));
    expect(parsed.athleteProfile?.sport).toBe("籃球");
    expect(parsed.athleteProfile?.nickname).toBeUndefined();
    expect(parsed.resumeDetails).toEqual({ education: "", experience: "", certificates: "" });
  });
  it("persists ATS stage changes and creates a pivot training notification", async () => {
    await mount();
    act(() => current?.setPipelineStage("SH-012", "pivot", "sales", "測試訊息ABC"));
    await waitFor(() =>
      expect(current?.pipeline.find((candidate) => candidate.athleteId === "SH-012")?.stage).toBe(
        "pivot",
      ),
    );
    expect(
      current?.pipeline.find((candidate) => candidate.athleteId === "SH-012")?.pivotCourse,
    ).toBe("sales");
    const notification = current?.notifications.find((item) => item.title === "企業職涯培訓建議");
    expect(notification).toBeDefined();
    expect(notification?.message).toContain("測試訊息ABC");
    expect(notification?.message).not.toMatch(/SH-\d+/);
  });
  it("does not send a pivot notification to the demo athlete for other candidates", async () => {
    await mount();
    act(() => current?.setPipelineStage("SH-028", "pivot", "sales", "給其他人才的訊息"));
    await waitFor(() =>
      expect(current?.pipeline.find((candidate) => candidate.athleteId === "SH-028")?.stage).toBe(
        "pivot",
      ),
    );
    expect(
      current?.notifications.some((item) => item.title === "企業職涯培訓建議"),
    ).toBe(false);
  });
  it("persists sandbox evaluation outcomes and training plans", async () => {
    const view = await mount();
    act(() => {
      current?.submitSandboxAnswer({
        scenarioId: "scenario-1",
        title: "新品上市",
        roleTag: "行銷",
        question: "如何推廣？",
        options: ["A", "B"],
        selectedOption: null,
        customAnswer: "先訪談用戶，再測試素材。",
        answerText: "先訪談用戶，再測試素材。",
      });
    });
    await waitFor(() => expect(current?.pendingAnswers).toHaveLength(1));
    const answer = current?.pendingAnswers[0];
    expect(answer).toBeDefined();
    act(() => {
      if (!answer) return;
      current?.decideEvaluation(answer, 88, "具備清楚的用戶洞察與測試思維。", "interview");
      current?.addFollowUpQuestion({
        id: "follow-up-1",
        title: "進階追問",
        role: "行銷",
        roleTag: "行銷",
        question: "如何驗證成效？",
        options: ["A", "B"],
        assignedTo: answer.athleteId,
        isFollowUp: true,
      });
      current?.activateLearningPlan("行銷");
    });
    view.unmount();
    await mount();
    expect(current?.pendingAnswers).toHaveLength(1);
    expect(current?.pendingAnswers[0]?.customAnswer).toBe("先訪談用戶，再測試素材。");
    expect(current?.enterpriseEvaluations[0]?.score).toBe(88);
    expect(current?.enterpriseEvaluations[0]?.decision).toBe("interview");
    expect(current?.followUpQuestions).toHaveLength(1);
    expect(current?.learningPlans[0]?.role).toBe("行銷");
    expect(
      current?.notifications.some((notification) => notification.title === "🎉 面試通知"),
    ).toBe(true);
  });
  it("updates and deletes scenarios while preserving submitted review history", async () => {
    await mount();
    const scenario = {
      id: "crud-scenario",
      title: "原情境",
      role: "行銷",
      roleTag: "行銷",
      question: "原問題？",
      options: ["選項 A", "選項 B"],
      assignedTo: "SH-012",
      isFollowUp: false,
    };
    act(() => current?.addScenario(scenario));
    await waitFor(() => expect(current?.scenarios).toHaveLength(1));
    act(() => current?.updateScenario({ ...scenario, title: "更新情境", question: "更新問題？" }));
    await waitFor(() => expect(current?.scenarios[0]?.title).toBe("更新情境"));
    act(() =>
      current?.submitSandboxAnswer({
        scenarioId: scenario.id,
        title: "更新情境",
        roleTag: scenario.roleTag,
        question: "更新問題？",
        options: scenario.options,
        selectedOption: 0,
        customAnswer: "",
        answerText: "選項 A",
      }),
    );
    await waitFor(() => expect(current?.pendingAnswers).toHaveLength(1));
    const answer = current?.pendingAnswers[0];
    expect(answer).toBeDefined();
    act(() => {
      if (answer) current?.decideEvaluation(answer, 80, "良好", "interview");
    });
    await waitFor(() => expect(current?.enterpriseEvaluations).toHaveLength(1));
    act(() => current?.deleteScenario(scenario.id));
    await waitFor(() => expect(current?.scenarios).toHaveLength(0));
    expect(current?.pendingAnswers).toHaveLength(1);
    expect(current?.enterpriseEvaluations).toHaveLength(1);
  });
  it("persists accepted assignments and partial course progress", async () => {
    const view = await mount();
    act(() => {
      current?.acceptCourseAssignment("pm");
      current?.setCourseProgress("pm", 33);
    });
    view.unmount();
    await mount();
    expect(current?.acceptedAssignments).toContain("pm");
    expect(current?.courseProgress["pm"]).toBe(33);
    expect(current?.passed).not.toContain("pm");
  });
  it("persists original comprehensive answers and applies HR decisions to the whole test", async () => {
    await mount();
    const testId = "comprehensive-test-1";
    const testAnswers = ["Brand", "Business", "Product", "Operations", "Customer"].map(
      (roleTag, index) => ({
        scenarioId: `scenario-${index}`,
        title: `Challenge ${index + 1}`,
        roleTag,
        question: `Question ${index + 1}?`,
        options: ["Option A", "Option B"],
        selectedOption: index,
        customAnswer: index === 2 ? "自填策略" : "",
        answerText: index === 2 ? "自填策略" : "Option A",
      }),
    );
    act(() => current?.submitSandboxTest(testAnswers, testId));
    await waitFor(() => expect(current?.pendingAnswers).toHaveLength(5));
    expect(
      current?.pendingAnswers.every(
        (answer) => answer.testId === testId && answer.answerText.length > 0,
      ),
    ).toBe(true);
    expect(current?.pendingAnswers[2]?.customAnswer).toBe("自填策略");
    act(() => current?.decideTestEvaluation(testId, 86, "適合跨部門專案協作。", "interview"));
    await waitFor(() => expect(current?.enterpriseEvaluations).toHaveLength(5));
    expect(
      current?.enterpriseEvaluations.every(
        (evaluation) => evaluation.score === 86 && evaluation.decision === "interview",
      ),
    ).toBe(true);
    expect(
      current?.notifications.filter((notification) => notification.title === "🎉 面試通知"),
    ).toHaveLength(1);
  });
});
