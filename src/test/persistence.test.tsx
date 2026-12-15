import { act, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  StoreProvider,
  useStore,
  STORAGE_KEY,
  getAccountStorageKey,
  initialState,
  parseStoredState,
} from "@/lib/store";
import type { PersistedState } from "@/lib/store";
import { DEFAULT_DEMO_ACCOUNT_ID } from "@/lib/demo-accounts";
import {
  createComprehensiveExam,
  SANDBOX_DEPARTMENTS,
  SANDBOX_QUESTION_BANK,
  suggestSandboxScore,
} from "@/lib/sandbox-bank";
import { generateRequirementScenarios } from "@/lib/enterprise-tools";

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
  localStorage.setItem(
    getAccountStorageKey(DEFAULT_DEMO_ACCOUNT_ID),
    JSON.stringify(initialState()),
  );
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
    expect(
      suggestSandboxScore([
        {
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
        },
      ]),
    ).toBeNull();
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
  it("anonymizes the demo athlete name in previously saved answers", () => {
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
    expect(parseStoredState(JSON.stringify(legacy)).pendingAnswers[0]?.athleteName).toBe(
      "匿名運動員",
    );
  });
  it("restores saved data before any mutation", async () => {
    const saved = { ...initialState(), exp: 999, isFirstVisit: false };
    localStorage.setItem(getAccountStorageKey(DEFAULT_DEMO_ACCOUNT_ID), JSON.stringify(saved));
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
  it("persists submitted answers with a complete role-fit analysis snapshot", async () => {
    await mount();
    const submittedAnswer = {
      scenarioId: "test-scenario",
      title: "流程協調",
      roleTag: "企業營運",
      question: "遇到流程變更時如何處理？",
      options: ["確認影響並同步團隊", "直接照舊執行"],
      selectedOption: 0,
      customAnswer: "",
      answerText: "確認影響並同步團隊",
      decisionSeconds: 23,
    };
    act(() => current?.submitSandboxTest([submittedAnswer], "history-test-1"));

    await waitFor(() => expect(current?.sandboxHistory).toHaveLength(1));
    const history = current?.sandboxHistory[0];
    expect(history).toMatchObject({
      id: "history-test-1",
      athleteId: "SH-012",
      answers: [{ ...submittedAnswer, athleteName: "匿名運動員", testId: "history-test-1" }],
    });
    expect(history?.analysis.answerCount).toBe(1);
    expect(history?.analysis.averageDecisionSeconds).toBe(23);
    expect(history?.analysis.roles.reduce((sum, role) => sum + role.percentage, 0)).toBe(100);
    expect(parseStoredState(localStorage.getItem(STORAGE_KEY)).sandboxHistory[0]?.id).toBe(
      "history-test-1",
    );
  });
  it("keeps all seven demo accounts isolated and restores the selected account after remount", async () => {
    localStorage.clear();
    const view = await mount();
    expect(current?.activeDemoAccountId).toBe("athlete-SH-012");
    expect(current?.sandboxHistory).toHaveLength(1);
    expect(
      current?.sandboxHistory[0]?.analysis.roles.slice(0, 4).map((role) => role.percentage),
    ).toEqual([48, 24, 18, 10]);

    act(() => {
      current?.setCourseProgress("pm", 88);
      current?.setActiveDemoAccount("athlete-SH-028");
    });
    await waitFor(() => expect(current?.activeDemoAccountId).toBe("athlete-SH-028"));
    expect(current?.exp).toBe(540);
    expect(current?.passed).toEqual(["brand", "sales"]);
    expect(current?.sandboxHistory).toHaveLength(2);
    expect(current?.athleteProfile?.sport).toBe("游泳");

    view.unmount();
    await mount();
    expect(current?.activeDemoAccountId).toBe("athlete-SH-028");
    expect(current?.courseProgress["brand"]).toBe(100);
    act(() => current?.setActiveDemoAccount("athlete-SH-012"));
    await waitFor(() => expect(current?.activeDemoAccountId).toBe("athlete-SH-012"));
    expect(current?.courseProgress["pm"]).toBe(88);
  });
  it("restores initial data for every demo account with one reset", async () => {
    localStorage.clear();
    await mount();
    act(() => {
      current?.setCourseProgress("pm", 99);
      current?.setActiveDemoAccount("enterprise-yongfeng");
    });
    await waitFor(() => expect(current?.activeDemoAccountId).toBe("enterprise-yongfeng"));
    expect(current?.enterpriseJobs.map((job) => job.title)).toEqual(["總務行政專員", "文件管理師"]);

    act(() => expect(current?.resetDemoData()).toBe(true));
    expect(current?.pipeline.some((candidate) => candidate.athleteId === "SH-056")).toBe(true);
    expect(current?.demoAthleteStates["SH-012"]?.courseProgress["pm"]).toBe(25);
  });
  it("migrates the legacy browser state and fills in the default demo profile", async () => {
    localStorage.clear();
    const legacy = initialState();
    legacy.exp = 865;
    legacy.courseProgress["pm"] = 63;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(legacy));
    await mount();

    expect(current?.exp).toBe(865);
    expect(current?.athleteProfile?.sport).toBe("籃球");
    expect(current?.courseProgress["pm"]).toBe(63);
    expect(current?.sandboxHistory).toHaveLength(1);
    expect(current?.matchRecords).toHaveLength(1);
  });
  it("syncs a new sandbox test and job application to its company pipeline", async () => {
    localStorage.clear();
    await mount();
    act(() => current?.setActiveDemoAccount("enterprise-dongneng"));
    await waitFor(() => expect(current?.activeDemoAccountId).toBe("enterprise-dongneng"));
    act(() => {
      current?.setJobRequirements({
        familyId: "marketing-project",
        roleId: "campaign-operations",
        weights: {
          動態協調應變: 85,
          資訊敏感與向上對齊: 50,
          流程規範與細緻度: 85,
          自主推進與跨部門溝通: 70,
        },
        pressure: { scheduleChanges: true, confidentiality: false, limitedResources: true },
      });
      current?.addScenario({
        id: "scenario-dispatched-campaign",
        title: "突發變更",
        role: "活動執行",
        roleTag: "活動執行",
        question: "時程改變時如何處理？",
        options: ["先對齊影響再同步團隊", "等待主管指示"],
        assignedTo: "SH-012",
        isFollowUp: false,
      });
    });
    act(() => current?.setActiveDemoAccount("athlete-SH-012"));
    await waitFor(() => expect(current?.activeDemoAccountId).toBe("athlete-SH-012"));
    const answer = {
      scenarioId: "scenario-dispatched-campaign",
      title: "突發變更",
      roleTag: "專案協調",
      question: "時程改變時如何處理？",
      options: ["先對齊影響再同步團隊", "等待主管指示"],
      selectedOption: 0,
      customAnswer: "",
      answerText: "先對齊影響再同步團隊",
      decisionSeconds: 18,
    };
    act(() => current?.submitSandboxTest([answer], "submission-sync-history"));
    await waitFor(() =>
      expect(current?.sandboxHistory.some((entry) => entry.id === "submission-sync-history")).toBe(
        true,
      ),
    );
    expect(
      current?.sandboxHistory.find((entry) => entry.id === "submission-sync-history")?.requirements
        .roleId,
    ).toBe("campaign-operations");
    act(() =>
      current?.applyForJob(
        {
          id: "job-operations",
          title: "營運專案協調",
          company: "星海科技股份有限公司",
        },
        82,
        ["動態協調指標達標"],
      ),
    );
    act(() => current?.setActiveDemoAccount("enterprise-dongneng"));
    await waitFor(() => expect(current?.activeDemoAccountId).toBe("enterprise-dongneng"));
    expect(current?.sandboxHistory.some((entry) => entry.id === "submission-sync-history")).toBe(
      true,
    );
    expect(current?.pipeline.some((candidate) => candidate.athleteId === "SH-012")).toBe(true);
    expect(current?.jobRequirements.roleId).toBe("campaign-operations");
    act(() => current?.setActiveDemoAccount("enterprise-xinghai"));
    await waitFor(() => expect(current?.activeDemoAccountId).toBe("enterprise-xinghai"));
    expect(current?.matchRecords.some((record) => record.jobId === "job-operations")).toBe(true);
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
        highestLevel: "",
        bio: "",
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
      highestLevel: "",
      bio: "",
    });
    expect(current?.passed).toContain("pm");
  });
  it("persists ATS stage changes and creates a pivot training notification", async () => {
    await mount();
    act(() => {
      current?.setActiveDemoAccount("enterprise-xinghai");
      current?.setPipelineStage("SH-028", "pivot", "sales");
    });
    await waitFor(() =>
      expect(current?.pipeline.find((candidate) => candidate.athleteId === "SH-028")?.stage).toBe(
        "pivot",
      ),
    );
    expect(
      current?.pipeline.find((candidate) => candidate.athleteId === "SH-028")?.pivotCourse,
    ).toBe("sales");
    expect(
      current?.notifications.some((notification) => notification.title === "企業職涯培訓建議"),
    ).toBe(true);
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
