import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { z } from "zod";
import type { CoachAccountId } from "@/lib/mentors";
import { DEFAULT_JOB_REQUIREMENTS, type JobRequirements } from "@/lib/role-fit";

const badgeSchema = z.object({ id: z.string(), name: z.string(), icon: z.string() });
const requestSchema = z.object({ id: z.number(), athleteId: z.string(), company: z.string(), status: z.enum(["pending", "granted", "declined"]) });
const scenarioSchema = z.object({ id: z.string(), title: z.string(), role: z.string(), roleTag: z.string().default("綜合職能"), question: z.string(), options: z.array(z.string()).min(2).max(4), assignedTo: z.string().default("SH-012"), isFollowUp: z.boolean().default(false) });
const pipelineSchema = z.object({
  athleteId: z.string(),
  stage: z.enum(["pending", "reviewing", "pivot", "hired"]),
  pivotCourse: z.string().optional(),
  updatedAt: z.string(),
});
const pendingAnswerSchema = z.object({ id: z.string(), scenarioId: z.string(), athleteId: z.string(), athleteName: z.string(), title: z.string(), roleTag: z.string(), question: z.string(), options: z.array(z.string()), selectedOption: z.number().int().nonnegative().nullable(), customAnswer: z.string(), answerText: z.string(), submittedAt: z.string(), testId: z.string().default(""), decisionSeconds: z.number().int().nonnegative().optional() });
const evaluationSchema = z.object({ id: z.string(), pendingAnswerId: z.string(), athleteId: z.string(), roleTag: z.string(), score: z.number().min(1).max(100), comment: z.string(), decision: z.enum(["interview", "followup", "pivot"]), pivotRole: z.string().optional(), createdAt: z.string() });
const notificationSchema = z.object({ id: z.string(), title: z.string(), message: z.string(), createdAt: z.string(), target: z.string(), read: z.boolean(), kind: z.enum(["request", "evaluation", "booking"]) });
const learningPlanSchema = z.object({ id: z.string(), role: z.string(), courseIds: z.array(z.string()), mentorId: z.number(), active: z.boolean(), createdAt: z.string() });
const athleteProfileSchema = z.object({
  sport: z.string().min(1),
  position: z.string().min(1),
  years: z.number().int().min(0).max(60),
  leadershipYears: z.number().int().min(0).max(60),
  nickname: z.string().max(20).optional(),
  status: z.enum(["active", "retired"]).optional(),
  ageGroup: z.enum(["20-24", "25-30", "31-40", "41-45"]).optional(),
}).refine((profile) => profile.leadershipYears <= profile.years);
const resumeDetailsSchema = z.object({
  education: z.string().max(300),
  experience: z.string().max(600),
  certificates: z.string().max(300),
});
const jobRequirementsSchema = z.object({
  familyId: z.enum(["administration", "marketing-project"]),
  roleId: z.string(),
  weights: z.object({
    動態協調應變: z.number().min(0).max(100),
    資訊敏感與向上對齊: z.number().min(0).max(100),
    流程規範與細緻度: z.number().min(0).max(100),
    自主推進與跨部門溝通: z.number().min(0).max(100),
  }),
  pressure: z.object({ scheduleChanges: z.boolean(), confidentiality: z.boolean(), limitedResources: z.boolean() }),
});
const DEMO_PIPELINE_UPDATED_AT = "2026-01-01T00:00:00.000Z";
export type Badge = z.infer<typeof badgeSchema>;
export type DataRequest = z.infer<typeof requestSchema>;
export type Scenario = z.infer<typeof scenarioSchema>;
export type PipelineCandidate = z.infer<typeof pipelineSchema>;
export type PendingAnswer = z.infer<typeof pendingAnswerSchema>;
export type EnterpriseEvaluation = z.infer<typeof evaluationSchema>;
export type AppNotification = z.infer<typeof notificationSchema>;
export type LearningPlan = z.infer<typeof learningPlanSchema>;
export type AthleteProfile = z.infer<typeof athleteProfileSchema>;
export type ResumeDetails = z.infer<typeof resumeDetailsSchema>;
export const STORAGE_KEY = "secondhalf-state-v1";
const stateSchema = z.object({
  exp: z.number().nonnegative(), badges: z.array(badgeSchema), isFirstVisit: z.boolean(),
  sandbox: z.object({ tabs: z.array(z.string()), tab: z.string(), answers: z.record(z.string(), z.number().int().nonnegative()) }),
  requests: z.array(requestSchema), bookings: z.record(z.string(), z.string()), passed: z.array(z.string()), reviewed: z.array(z.number()), scenarios: z.array(scenarioSchema),
  pendingAnswers: z.array(pendingAnswerSchema).default([]), enterpriseEvaluations: z.array(evaluationSchema).default([]), followUpQuestions: z.array(scenarioSchema).default([]),
  notifications: z.array(notificationSchema).default([]), learningPlans: z.array(learningPlanSchema).default([]),
  courseProgress: z.record(z.string(), z.number().int().min(0).max(100)).default({}), acceptedAssignments: z.array(z.string()).default([]),
  coachAccountId: z.enum(["coach-lin", "coach-chen", "coach-wang", "coach-zhang"]).nullable().default(null),
  athleteProfile: athleteProfileSchema.nullable().default(null),
  resumeDetails: resumeDetailsSchema.default({ education: "", experience: "", certificates: "" }),
  jobRequirements: jobRequirementsSchema.default(DEFAULT_JOB_REQUIREMENTS),
  pipeline: z.array(pipelineSchema).default([
    { athleteId: "SH-012", stage: "reviewing", updatedAt: DEMO_PIPELINE_UPDATED_AT },
    { athleteId: "SH-028", stage: "pending", updatedAt: DEMO_PIPELINE_UPDATED_AT },
    { athleteId: "SH-041", stage: "pivot", pivotCourse: "coach", updatedAt: DEMO_PIPELINE_UPDATED_AT },
    { athleteId: "SH-056", stage: "hired", updatedAt: DEMO_PIPELINE_UPDATED_AT },
  ]),
});
export type PersistedState = z.infer<typeof stateSchema>;
export function initialState(): PersistedState {
  return { exp: 720, isFirstVisit: true, badges: [
    { id: "gold", name: "賽事驗證金牌", icon: "🥇" }, { id: "cert", name: "專案基礎證照", icon: "📜" },
    { id: "team", name: "團隊領袖", icon: "🛡️" }, { id: "grit", name: "百日不間斷", icon: "🔥" },
  ], sandbox: { tabs: ["pm", "sales", "ops"], tab: "pm", answers: {} },
    requests: [ { id: 1, athleteId: "SH-012", company: "鋒線科技股份有限公司", status: "pending" }, { id: 2, athleteId: "SH-012", company: "快攻物流集團", status: "pending" }, { id: 3, athleteId: "SH-012", company: "籃板行銷顧問", status: "granted" } ],
    bookings: {}, passed: [], reviewed: [], scenarios: [], pendingAnswers: [], enterpriseEvaluations: [], followUpQuestions: [], notifications: [], learningPlans: [], courseProgress: {}, acceptedAssignments: [], coachAccountId: null, athleteProfile: null, resumeDetails: { education: "", experience: "", certificates: "" }, jobRequirements: DEFAULT_JOB_REQUIREMENTS, pipeline: [
      { athleteId: "SH-012", stage: "reviewing", updatedAt: DEMO_PIPELINE_UPDATED_AT },
      { athleteId: "SH-028", stage: "pending", updatedAt: DEMO_PIPELINE_UPDATED_AT },
      { athleteId: "SH-041", stage: "pivot", pivotCourse: "coach", updatedAt: DEMO_PIPELINE_UPDATED_AT },
      { athleteId: "SH-056", stage: "hired", updatedAt: DEMO_PIPELINE_UPDATED_AT },
    ] };
}
export function parseStoredState(raw: string | null): PersistedState {
  if (!raw) return initialState();
  try {
    const result = stateSchema.safeParse(JSON.parse(raw));
    if (!result.success) return initialState();
    return {
      ...result.data,
      pendingAnswers: result.data.pendingAnswers.map((answer) =>
        answer.athleteId === "SH-012" ? { ...answer, athleteName: "王小明" } : answer,
      ),
    };
  } catch {
    return initialState();
  }
}
type Store = PersistedState & {
  hydrated: boolean; storageError: boolean; toast: string | null; showToast: (message: string) => void;
  setIsFirstVisit: (value: boolean) => void; addExp: (n: number) => void; addBadge: (badge: Badge) => void;
  setRequestStatus: (id: number, status: DataRequest["status"]) => void; requestAccess: (athleteId: string) => void;
  selectSandbox: (tab: string) => void; answerSandbox: (key: string, answer: number) => void; rerouteSandbox: () => void;
  bookMentor: (id: number, slot: string) => void; completeCourse: (badge: Badge, courseId: string) => void;
  reviewMentor: (id: number) => void; addScenario: (scenario: Scenario) => void;
  updateScenario: (scenario: Scenario) => void; deleteScenario: (id: string) => void;
  submitSandboxAnswer: (answer: Omit<PendingAnswer, "id" | "athleteId" | "athleteName" | "submittedAt" | "testId">) => void;
  submitSandboxTest: (answers: Array<Omit<PendingAnswer, "id" | "athleteId" | "athleteName" | "submittedAt" | "testId">>, testId: string) => void;
  decideEvaluation: (answer: PendingAnswer, score: number, comment: string, decision: EnterpriseEvaluation["decision"], pivotRole?: string) => void;
  decideTestEvaluation: (testId: string, score: number, comment: string, decision: EnterpriseEvaluation["decision"], pivotRole?: string) => void;
  addFollowUpQuestion: (scenario: Scenario) => void; activateLearningPlan: (role: string) => void;
  markNotificationRead: (id: string) => void;
  setCourseProgress: (courseId: string, progress: number) => void; acceptCourseAssignment: (courseId: string) => void;
  setCoachAccount: (id: CoachAccountId | null) => void;
  setAthleteProfile: (profile: AthleteProfile) => void;
  setResumeDetails: (details: ResumeDetails) => void;
  setJobRequirements: (requirements: JobRequirements) => void;
  setPipelineStage: (athleteId: string, stage: PipelineCandidate["stage"], pivotCourse?: string, message?: string) => void;
};
const Ctx = createContext<Store | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initialState);
  const [hydrated, setHydrated] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    try { setState(parseStoredState(localStorage.getItem(STORAGE_KEY))); } catch { setStorageError(true); }
    setHydrated(true);
    const sync = (e: StorageEvent) => { if (e.key === STORAGE_KEY || e.key === null) setState(parseStoredState(e.newValue)); };
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener("storage", sync); if (timer.current) clearTimeout(timer.current); };
  }, []);
  const update = (fn: (s: PersistedState) => PersistedState) => {
    if (!hydrated) return;
    setState(previous => {
      let latest = previous;
      try { const raw = localStorage.getItem(STORAGE_KEY); if (raw) latest = parseStoredState(raw); } catch { /* Keep in-memory state when storage is unavailable. */ }
      const next = fn(latest);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { setStorageError(true); }
      return next;
    });
  };
  const showToast = (message: string) => { if (timer.current) clearTimeout(timer.current); setToast(message); timer.current = setTimeout(() => setToast(null), 3800); };
  const notification = (title: string, message: string, target: string, kind: AppNotification["kind"]): AppNotification => ({ id: crypto.randomUUID(), title, message, createdAt: new Date().toISOString(), target, read: false, kind });
  return <Ctx.Provider value={{ ...state, hydrated, storageError, toast, showToast,
    setIsFirstVisit: v => update(s => ({ ...s, isFirstVisit: v })),
    addExp: n => update(s => ({ ...s, exp: s.exp + n })),
    addBadge: b => update(s => ({ ...s, badges: s.badges.some(x => x.id === b.id) ? s.badges : [...s.badges, b] })),
    setRequestStatus: (id, status) => update(s => ({ ...s, requests: s.requests.map(r => r.id === id ? { ...r, status } : r) })),
    requestAccess: athleteId => update(s => {
      const company = "鋒線科技股份有限公司";
      const alreadyRequested = s.requests.some(r => r.athleteId === athleteId && r.company === company);
      const alreadyNotified = s.notifications.some(n => n.kind === "request" && n.message.includes(athleteId));
      if (alreadyRequested && alreadyNotified) return s;
      return { ...s, requests: alreadyRequested ? s.requests : [...s.requests, { id: Math.max(0, ...s.requests.map(r => r.id)) + 1, athleteId, company, status: "pending" }], notifications: [...s.notifications, notification("企業調閱請求", `${athleteId}：${company}希望調閱您的資料。`, "/athlete#requests", "request")] };
    }),
    selectSandbox: tab => update(s => ({ ...s, sandbox: { ...s.sandbox, tab } })),
    answerSandbox: (key, answer) => update(s => s.sandbox.answers[key] !== undefined ? s : ({ ...s, exp: s.exp + 20, sandbox: { ...s.sandbox, answers: { ...s.sandbox.answers, [key]: answer } } })),
    rerouteSandbox: () => update(s => ({ ...s, sandbox: { ...s.sandbox, tabs: ["front", "sales", "ops"], tab: "front" } })),
    bookMentor: (id, slot) => update(s => ({ ...s, bookings: { ...s.bookings, [id]: slot }, notifications: [...s.notifications, notification("導師預約已確認", `您的導師預約時段為 ${slot}。`, "/athlete/mentors", "booking")] })),
    completeCourse: (badge, courseId) => update(s => {
      if (s.passed.includes(courseId)) return s;
      let badges = s.badges.some(existing => existing.id === badge.id) ? s.badges : [...s.badges, badge];
      if (courseId === "pm" && !badges.some(existing => existing.id === "propivot-bronze")) {
        badges = [...badges, { id: "propivot-bronze", name: "ProPivot 銅牌徽章", icon: "🥉" }];
      }
      const hasInterviewPromise = courseId === "pm" || courseId === "sales";
      const promiseBadge: Badge = { id: `interview-${courseId}`, name: `${courseId === "pm" ? "鋒線科技" : "快攻物流"}保障面試憑證`, icon: "🎟️" };
      return { ...s, exp: s.exp + 150, passed: [...s.passed, courseId], courseProgress: { ...s.courseProgress, [courseId]: 100 }, badges: hasInterviewPromise && !badges.some(existing => existing.id === promiseBadge.id) ? [...badges, promiseBadge] : badges };
    }),
    reviewMentor: id => update(s => s.reviewed.includes(id) ? s : ({ ...s, exp: s.exp + 50, reviewed: [...s.reviewed, id] })),
    addScenario: scenario => update(s => ({ ...s, scenarios: [...s.scenarios, scenario] })),
    updateScenario: scenario => update(s => ({ ...s, scenarios: s.scenarios.map(item => item.id === scenario.id ? scenario : item), followUpQuestions: s.followUpQuestions.map(item => item.id === scenario.id ? scenario : item) })),
    deleteScenario: id => update(s => ({ ...s, scenarios: s.scenarios.filter(scenario => scenario.id !== id), followUpQuestions: s.followUpQuestions.filter(question => question.id !== id) })),
    submitSandboxAnswer: answer => update(s => s.pendingAnswers.some(a => a.scenarioId === answer.scenarioId && a.athleteId === "SH-012") ? s : ({ ...s, exp: s.exp + 20, pendingAnswers: [...s.pendingAnswers, { ...answer, id: crypto.randomUUID(), athleteId: "SH-012", athleteName: "王小明", submittedAt: new Date().toISOString(), testId: "" }] })),
    submitSandboxTest: (answers, testId) => update(s => s.pendingAnswers.some(answer => answer.testId === testId) ? s : ({ ...s, exp: s.exp + 20, pendingAnswers: [...s.pendingAnswers, ...answers.map(answer => ({ ...answer, id: crypto.randomUUID(), athleteId: "SH-012", athleteName: "王小明", submittedAt: new Date().toISOString(), testId }))] })),
    decideEvaluation: (answer, score, comment, decision, pivotRole) => update(s => {
      const previous = s.enterpriseEvaluations.find(e => e.pendingAnswerId === answer.id);
      const evaluation: EnterpriseEvaluation = { id: previous?.id ?? crypto.randomUUID(), pendingAnswerId: answer.id, athleteId: answer.athleteId, roleTag: answer.roleTag, score, comment, decision, ...(pivotRole ? { pivotRole } : {}), createdAt: new Date().toISOString() };
      const evaluations = previous ? s.enterpriseEvaluations.map(e => e.id === previous.id ? evaluation : e) : [...s.enterpriseEvaluations, evaluation];
      const outcome = decision === "interview" ? `企業已邀請您面試「${answer.roleTag}」職位。` : decision === "pivot" ? `經過沙盒實戰，企業發現您的特質在「${pivotRole ?? "新職位"}」職位能發揮更大潛力！已為您重新導航並推薦專屬課程。` : "企業已為您追加一題進階情境，完成後即可繼續評估。";
      return { ...s, enterpriseEvaluations: evaluations, notifications: [...s.notifications, notification(decision === "interview" ? "🎉 面試通知" : decision === "pivot" ? "💡 職涯轉向建議" : "📝 已追加情境題", outcome, "/athlete#offers", "evaluation")] };
    }),
    decideTestEvaluation: (testId, score, comment, decision, pivotRole) => update(s => {
      const answers = s.pendingAnswers.filter(answer => answer.testId === testId);
      if (answers.length === 0) return s;
      const now = new Date().toISOString();
      const evaluations = [...s.enterpriseEvaluations];
      for (const answer of answers) {
        const previousIndex = evaluations.findIndex(evaluation => evaluation.pendingAnswerId === answer.id);
        const evaluation: EnterpriseEvaluation = { id: previousIndex >= 0 ? evaluations[previousIndex]!.id : crypto.randomUUID(), pendingAnswerId: answer.id, athleteId: answer.athleteId, roleTag: answer.roleTag, score, comment, decision, ...(pivotRole ? { pivotRole } : {}), createdAt: now };
        if (previousIndex >= 0) evaluations[previousIndex] = evaluation;
        else evaluations.push(evaluation);
      }
      const role = pivotRole ?? answers[0]?.roleTag ?? "適配職位";
      const outcome = decision === "interview" ? `企業已完成綜合沙盒評量，邀請您面試「${role}」職位。` : decision === "pivot" ? `經過沙盒實戰，企業發現您的特質在「${role}」職位能發揮更大潛力！已為您重新導航並推薦專屬課程。` : "企業已完成初步閱卷，並為您追加進階情境題。";
      return { ...s, enterpriseEvaluations: evaluations, notifications: [...s.notifications, notification(decision === "interview" ? "🎉 面試通知" : decision === "pivot" ? "💡 職涯轉向建議" : "📝 已追加情境題", outcome, "/athlete#offers", "evaluation")] };
    }),
    addFollowUpQuestion: scenario => update(s => ({ ...s, followUpQuestions: [...s.followUpQuestions, scenario], scenarios: [...s.scenarios, scenario] })),
    activateLearningPlan: role => update(s => s.learningPlans.some(p => p.role === role && p.active) ? s : ({ ...s, learningPlans: [...s.learningPlans, { id: crypto.randomUUID(), role, courseIds: role.includes("行銷") || role.includes("Marketing") ? ["brand", "data"] : role.includes("業務") || role.includes("Business") || role.includes("拓展") || role.includes("Partnership") ? ["sales", "coach"] : ["pm", "coach"], mentorId: role.includes("行銷") || role.includes("Marketing") ? 4 : role.includes("業務") || role.includes("Business") || role.includes("拓展") || role.includes("Partnership") ? 2 : 1, active: true, createdAt: new Date().toISOString() }] })),
    markNotificationRead: id => update(s => ({ ...s, notifications: s.notifications.map(n => n.id === id ? { ...n, read: true } : n) })),
    setCourseProgress: (courseId, progress) => update(s => s.passed.includes(courseId) ? s : ({ ...s, courseProgress: { ...s.courseProgress, [courseId]: Math.max(s.courseProgress[courseId] ?? 0, Math.min(100, Math.max(0, Math.round(progress)))) } })),
    acceptCourseAssignment: courseId => update(s => ({ ...s, acceptedAssignments: s.acceptedAssignments.includes(courseId) ? s.acceptedAssignments : [...s.acceptedAssignments, courseId] })),
    setCoachAccount: id => update(s => ({ ...s, coachAccountId: id })),
    setAthleteProfile: athleteProfile => update(s => ({ ...s, athleteProfile })),
    setResumeDetails: resumeDetails => update(s => ({ ...s, resumeDetails })),
    setJobRequirements: jobRequirements => update(s => ({ ...s, jobRequirements })),
    setPipelineStage: (athleteId, stage, pivotCourse, message) => update(s => {
      const pipeline = s.pipeline.map(candidate => candidate.athleteId === athleteId
        ? { athleteId, stage, ...(pivotCourse ? { pivotCourse } : {}), updatedAt: new Date().toISOString() }
        : candidate);
      if (stage !== "pivot" || !pivotCourse) return { ...s, pipeline };
      const courseNames: Record<string, string> = {
        pm: "敏捷專案管理實戰",
        sales: "B2B 業務開發攻略",
        data: "Google 數據分析證照班",
        coach: "企業教練與團隊引導",
        brand: "運動品牌行銷入門",
      };
      const courseName = courseNames[pivotCourse] ?? "推薦微課程";
      // 示範只有一位運動員（SH-012）有通知收件匣；其他人才不產生通知，避免通知出現在錯誤的人身上。
      if (athleteId !== "SH-012") return { ...s, pipeline };
      const note = message?.trim() || "為下一階段職涯累積實力。";
      return {
        ...s,
        pipeline,
        notifications: [
          ...s.notifications,
          notification(
            "企業職涯培訓建議",
            `鋒線科技建議您進修「${courseName}」。${note}`,
            "/athlete/farm",
            "evaluation",
          ),
        ],
      };
    }),
  }}>{children}</Ctx.Provider>;
}
export function useStore() { const c = useContext(Ctx); if (!c) throw new Error("useStore outside provider"); return c; }
