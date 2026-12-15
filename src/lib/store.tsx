import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { z } from "zod";
import type { CoachAccountId } from "@/lib/mentors";
import { DEFAULT_ENTERPRISE_JOBS, type EnterpriseJob } from "@/lib/matching";
import {
  ATHLETE_DEMO_ACCOUNT_IDS,
  DEFAULT_DEMO_ACCOUNT_ID,
  DEMO_ACCOUNTS,
  ENTERPRISE_DEMO_ACCOUNT_IDS,
  getAthleteIdFromDemoAccount,
  getDemoAccount,
} from "@/lib/demo-accounts";
import { ATHLETES } from "@/lib/athletes";
import {
  calculateRoleFit,
  DEFAULT_JOB_REQUIREMENTS,
  type JobRequirements,
  type RoleFitResult,
} from "@/lib/role-fit";
import { validateCustomAnswer } from "@/lib/answer-validation";
import type { MatchTrackingRecord, MatchTrackingStatus } from "@/lib/matching";

const badgeSchema = z.object({ id: z.string(), name: z.string(), icon: z.string() });
const requestSchema = z.object({
  id: z.number(),
  athleteId: z.string(),
  company: z.string(),
  status: z.enum(["pending", "granted", "declined"]),
});
const jobRequirementsSchema = z.object({
  familyId: z.enum(["administration", "marketing-project", "business-hr"]),
  roleId: z.string(),
  weights: z.object({
    動態協調應變: z.number().min(0).max(100),
    資訊敏感與向上對齊: z.number().min(0).max(100),
    流程規範與細緻度: z.number().min(0).max(100),
    自主推進與跨部門溝通: z.number().min(0).max(100),
  }),
  pressure: z.object({
    scheduleChanges: z.boolean(),
    confidentiality: z.boolean(),
    limitedResources: z.boolean(),
  }),
});
const scenarioSchema = z.object({
  id: z.string(),
  title: z.string(),
  role: z.string(),
  roleTag: z.string().default("綜合職能"),
  question: z.string(),
  options: z.array(z.string()).min(2).max(4),
  assignedTo: z.string().default("SH-012"),
  isFollowUp: z.boolean().default(false),
  requirements: jobRequirementsSchema.optional(),
});
const pipelineSchema = z.object({
  athleteId: z.string(),
  stage: z.enum(["pending", "reviewing", "pivot", "hired"]),
  pivotCourse: z.string().optional(),
  updatedAt: z.string(),
});
const pendingAnswerSchema = z.object({
  id: z.string(),
  scenarioId: z.string(),
  athleteId: z.string(),
  athleteName: z.string(),
  title: z.string(),
  roleTag: z.string(),
  question: z.string(),
  options: z.array(z.string()),
  selectedOption: z.number().int().nonnegative().nullable(),
  customAnswer: z.string(),
  answerText: z.string(),
  submittedAt: z.string(),
  testId: z.string().default(""),
  decisionSeconds: z.number().int().nonnegative().optional(),
});
const evaluationSchema = z.object({
  id: z.string(),
  pendingAnswerId: z.string(),
  athleteId: z.string(),
  roleTag: z.string(),
  score: z.number().min(1).max(100),
  comment: z.string(),
  decision: z.enum(["interview", "followup", "pivot"]),
  pivotRole: z.string().optional(),
  createdAt: z.string(),
});
const notificationSchema = z.object({
  id: z.string(),
  title: z.string(),
  message: z.string(),
  createdAt: z.string(),
  target: z.string(),
  read: z.boolean(),
  kind: z.enum(["request", "evaluation", "booking"]),
  athleteId: z.string().optional().default("SH-012"),
  company: z.string().optional(),
});
const matchTimelineSchema = z.object({
  status: z.enum(["推薦職缺", "已應徵", "評估中", "面試中", "已錄取", "已到職", "建議轉向"]),
  updatedAt: z.string(),
  note: z.string(),
});
const matchRecordSchema = z.object({
  id: z.string(),
  athleteId: z.string(),
  jobId: z.string(),
  jobTitle: z.string(),
  company: z.string(),
  matchScore: z.number().min(0).max(100),
  reasons: z.array(z.string()),
  status: z.enum(["推薦職缺", "已應徵", "評估中", "面試中", "已錄取", "已到職", "建議轉向"]),
  timeline: z.array(matchTimelineSchema),
  source: z.enum(["recommended", "interview"]),
  authorization: z
    .object({
      profile: z.boolean(),
      sandbox: z.boolean(),
      courses: z.boolean(),
    })
    .optional()
    .default({ profile: true, sandbox: true, courses: true }),
});
const learningPlanSchema = z.object({
  id: z.string(),
  role: z.string(),
  courseIds: z.array(z.string()),
  mentorId: z.number(),
  active: z.boolean(),
  createdAt: z.string(),
});
const resumeExperienceSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  role: z.string().min(1),
  period: z.string().min(1),
  action: z.string().min(1),
  result: z.string().min(1),
  dimensions: z.array(
    z.enum([
      "動態協調應變",
      "資訊敏感與向上對齊",
      "流程規範與細緻度",
      "自主推進與跨部門溝通",
      "專案排程與進度追蹤",
      "會議紀要與資料整理",
      "數據分析與報表製作",
      "活動執行與跨部門協作",
    ]),
  ),
});
const professionalCredentialSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  issuer: z.string().min(1),
  obtainedAt: z.string().min(1),
  credentialUrl: z.string().optional().default(""),
});
const athleteProfileSchema = z
  .object({
    sport: z.string().min(1),
    position: z.string().min(1),
    years: z.number().int().min(0).max(60),
    leadershipYears: z.number().int().min(0).max(60),
    highestLevel: z.string().optional().default(""),
    bio: z.string().optional().default(""),
  })
  .refine((profile) => profile.leadershipYears <= profile.years);
const enterpriseJobSchema = z.object({
  id: z.string(),
  title: z.string(),
  company: z.string(),
  targetRole: z.string(),
  weights: z.object({
    dynamic: z.number(),
    information: z.number(),
    process: z.number(),
    initiative: z.number(),
  }),
  courseIds: z.array(z.string()),
  courseNames: z.array(z.string()),
  summary: z.string(),
});
const roleFitResultSchema = z.object({
  familyName: z.string(),
  behavior: jobRequirementsSchema.shape.weights,
  roles: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      familyId: z.enum(["administration", "marketing-project", "business-hr"]),
      weights: jobRequirementsSchema.shape.weights,
      gaps: z.array(z.string()),
      courses: z.array(z.string()),
      score: z.number(),
      percentage: z.number(),
      preparation: z.number(),
      interviewUnlocked: z.boolean(),
    }),
  ),
  isSample: z.boolean(),
  answerCount: z.number(),
  averageDecisionSeconds: z.number().nullable(),
  communicationTendency: z.string(),
  validAnswerCount: z.number(),
  validAnswerRatio: z.number(),
  analysisEligible: z.boolean(),
});
const sandboxHistorySchema = z.object({
  id: z.string(),
  athleteId: z.string(),
  submittedAt: z.string(),
  requirements: jobRequirementsSchema,
  answers: z.array(pendingAnswerSchema),
  analysis: roleFitResultSchema,
});
const DEMO_PIPELINE_UPDATED_AT = "2026-01-01T00:00:00.000Z";
const COMPANY_BY_ROLE_ID: Record<string, string> = {
  secretary: "星海科技股份有限公司",
  "admin-manager": "星海科技股份有限公司",
  "project-coordinator": "星海科技股份有限公司",
  "recruiting-coordinator": "星海科技股份有限公司",
  "campaign-operations": "動能整合行銷有限公司",
  "marketing-planner": "動能整合行銷有限公司",
  "partnership-executive": "動能整合行銷有限公司",
  "admin-assistant": "永豐實業股份有限公司",
  "office-manager": "永豐實業股份有限公司",
  "document-controller": "永豐實業股份有限公司",
  "admin-officer": "永豐實業股份有限公司",
  "people-operations": "永豐實業股份有限公司",
  "business-operations": "永豐實業股份有限公司",
};
export type Badge = z.infer<typeof badgeSchema>;
export type DataRequest = z.infer<typeof requestSchema>;
export type Scenario = z.infer<typeof scenarioSchema>;
export type PipelineCandidate = z.infer<typeof pipelineSchema>;
export type PendingAnswer = z.infer<typeof pendingAnswerSchema>;
export type SandboxHistoryEntry = {
  id: string;
  athleteId: string;
  submittedAt: string;
  requirements: JobRequirements;
  answers: PendingAnswer[];
  analysis: RoleFitResult;
};
export type EnterpriseEvaluation = z.infer<typeof evaluationSchema>;
export type AppNotification = z.infer<typeof notificationSchema>;
export type LearningPlan = z.infer<typeof learningPlanSchema>;
export type AthleteProfile = z.infer<typeof athleteProfileSchema>;
export type ResumeExperience = z.infer<typeof resumeExperienceSchema>;
export type ProfessionalCredential = z.infer<typeof professionalCredentialSchema>;
export type MatchRecord = z.infer<typeof matchRecordSchema>;
export const STORAGE_KEY = "secondhalf-state-v1";
export const ACTIVE_DEMO_ACCOUNT_KEY = "secondhalf-demo-account-v1";
const ACCOUNT_STORAGE_PREFIX = `${STORAGE_KEY}:account:`;
export const getAccountStorageKey = (accountId: string) => `${ACCOUNT_STORAGE_PREFIX}${accountId}`;
const stateSchema = z.object({
  exp: z.number().nonnegative(),
  badges: z.array(badgeSchema),
  isFirstVisit: z.boolean(),
  sandbox: z.object({
    tabs: z.array(z.string()),
    tab: z.string(),
    answers: z.record(z.string(), z.number().int().nonnegative()),
  }),
  requests: z.array(requestSchema),
  bookings: z.record(z.string(), z.string()),
  passed: z.array(z.string()),
  reviewed: z.array(z.number()),
  scenarios: z.array(scenarioSchema),
  pendingAnswers: z.array(pendingAnswerSchema).default([]),
  sandboxHistory: z.array(sandboxHistorySchema).default([]),
  activeSandboxTestId: z.string().nullable().default(null),
  sandboxExamIds: z.array(z.string()).default([]),
  enterpriseEvaluations: z.array(evaluationSchema).default([]),
  followUpQuestions: z.array(scenarioSchema).default([]),
  notifications: z.array(notificationSchema).default([]),
  learningPlans: z.array(learningPlanSchema).default([]),
  matchRecords: z.array(matchRecordSchema).default([]),
  resumeExperiences: z.array(resumeExperienceSchema).default([]),
  professionalCredentials: z.array(professionalCredentialSchema).default([]),
  courseProgress: z.record(z.string(), z.number().int().min(0).max(100)).default({}),
  acceptedAssignments: z.array(z.string()).default([]),
  coachAccountId: z
    .enum(["coach-lin", "coach-chen", "coach-wang", "coach-zhang"])
    .nullable()
    .default(null),
  athleteProfile: athleteProfileSchema.nullable().default(null),
  jobRequirements: jobRequirementsSchema.default(DEFAULT_JOB_REQUIREMENTS),
  enterpriseJobs: z.array(enterpriseJobSchema).default(DEFAULT_ENTERPRISE_JOBS),
  pipeline: z.array(pipelineSchema).default([
    { athleteId: "SH-012", stage: "reviewing", updatedAt: DEMO_PIPELINE_UPDATED_AT },
    { athleteId: "SH-028", stage: "pending", updatedAt: DEMO_PIPELINE_UPDATED_AT },
    {
      athleteId: "SH-041",
      stage: "pivot",
      pivotCourse: "coach",
      updatedAt: DEMO_PIPELINE_UPDATED_AT,
    },
    { athleteId: "SH-056", stage: "hired", updatedAt: DEMO_PIPELINE_UPDATED_AT },
  ]),
});
export type PersistedState = z.infer<typeof stateSchema>;
export function initialState(): PersistedState {
  return {
    exp: 720,
    isFirstVisit: true,
    badges: [
      { id: "gold", name: "賽事驗證金牌", icon: "🥇" },
      { id: "cert", name: "專案基礎證照", icon: "📜" },
      { id: "team", name: "團隊領袖", icon: "🛡️" },
      { id: "grit", name: "百日不間斷", icon: "🔥" },
    ],
    sandbox: { tabs: ["pm", "sales", "ops"], tab: "pm", answers: {} },
    requests: [
      { id: 1, athleteId: "SH-012", company: "星海科技股份有限公司", status: "pending" },
      { id: 2, athleteId: "SH-028", company: "動能整合行銷有限公司", status: "pending" },
      { id: 3, athleteId: "SH-056", company: "永豐實業股份有限公司", status: "granted" },
    ],
    bookings: {},
    passed: [],
    reviewed: [],
    scenarios: [],
    pendingAnswers: [],
    sandboxHistory: [],
    activeSandboxTestId: null,
    sandboxExamIds: [],
    enterpriseEvaluations: [],
    followUpQuestions: [],
    notifications: [],
    learningPlans: [],
    matchRecords: [],
    resumeExperiences: [],
    professionalCredentials: [],
    courseProgress: {
      pm: 25,
      sales: 100,
      data: 42,
      brand: 25,
      coach: 58,
      pmp: 0,
    },
    acceptedAssignments: [],
    coachAccountId: null,
    athleteProfile: null,
    jobRequirements: DEFAULT_JOB_REQUIREMENTS,
    enterpriseJobs: DEFAULT_ENTERPRISE_JOBS,
    pipeline: [
      { athleteId: "SH-012", stage: "reviewing", updatedAt: DEMO_PIPELINE_UPDATED_AT },
      { athleteId: "SH-028", stage: "pending", updatedAt: DEMO_PIPELINE_UPDATED_AT },
      {
        athleteId: "SH-041",
        stage: "pivot",
        pivotCourse: "coach",
        updatedAt: DEMO_PIPELINE_UPDATED_AT,
      },
      { athleteId: "SH-056", stage: "hired", updatedAt: DEMO_PIPELINE_UPDATED_AT },
    ],
  };
}
export function parseStoredState(raw: string | null): PersistedState {
  if (!raw) return initialState();
  try {
    const result = stateSchema.safeParse(JSON.parse(raw));
    if (!result.success) return initialState();
    const demoProgress: Record<string, number> = {
      pm: 25,
      sales: 100,
      data: 42,
      brand: 25,
      coach: 58,
      pmp: 0,
    };
    const courseProgress = { ...result.data.courseProgress };
    for (const [courseId, progress] of Object.entries(demoProgress)) {
      if (courseProgress[courseId] === undefined) courseProgress[courseId] = progress;
    }
    return {
      ...result.data,
      courseProgress,
      pendingAnswers: result.data.pendingAnswers.map((answer) => ({
        ...answer,
        athleteName: "匿名運動員",
      })),
    };
  } catch {
    return initialState();
  }
}

const DEMO_ANSWER_PROMPTS = [
  {
    title: "突發變更與時程協調",
    question: "關鍵時程臨時變動時，你會如何協調相關人員並維持進度？",
    options: [
      "先對齊影響與優先順序，再同步提出可行時程",
      "先處理眼前任務，稍後再通知相關人員",
      "依原訂流程逐步確認後再調整",
    ],
  },
  {
    title: "資訊確認與回報",
    question: "收到未完整的工作資訊時，你會如何確認並回報？",
    options: [
      "確認來源與缺漏，整理重點後回報",
      "先依經驗補齊資訊並繼續執行",
      "等待主管提供完整指示",
    ],
  },
  {
    title: "流程與文件管理",
    question: "交付文件前，你會採取哪些檢查方式？",
    options: [
      "依清單核對版本、欄位與附件並留下紀錄",
      "快速檢查主要內容後交付",
      "先送出再依回饋修正",
    ],
  },
  {
    title: "跨部門合作",
    question: "合作單位進度落後時，你會如何推動下一步？",
    options: [
      "主動確認阻礙、責任人與下一個回報時間",
      "先完成自己負責的部分",
      "請主管出面協調後再行動",
    ],
  },
  {
    title: "優先級判斷",
    question: "多項任務同時到期時，你會如何安排處理順序？",
    options: ["比較影響、風險與截止時間後重新排序", "先做最熟悉的任務", "平均分配時間給每項任務"],
  },
];

const DEMO_JOB_REQUIREMENTS: Record<string, JobRequirements> = {
  "job-executive-secretary": {
    familyId: "administration",
    roleId: "secretary",
    weights: {
      動態協調應變: 28,
      資訊敏感與向上對齊: 30,
      流程規範與細緻度: 28,
      自主推進與跨部門溝通: 14,
    },
    pressure: { scheduleChanges: true, confidentiality: true, limitedResources: false },
  },
  "job-sports-marketing": {
    familyId: "marketing-project",
    roleId: "campaign-operations",
    weights: {
      動態協調應變: 24,
      資訊敏感與向上對齊: 24,
      流程規範與細緻度: 18,
      自主推進與跨部門溝通: 34,
    },
    pressure: { scheduleChanges: true, confidentiality: false, limitedResources: true },
  },
  "job-general-affairs": {
    familyId: "administration",
    roleId: "office-manager",
    weights: {
      動態協調應變: 20,
      資訊敏感與向上對齊: 24,
      流程規範與細緻度: 40,
      自主推進與跨部門溝通: 16,
    },
    pressure: { scheduleChanges: false, confidentiality: true, limitedResources: true },
  },
};

function createDemoSandboxHistory(
  athleteId: string,
  count: number,
  requirements: JobRequirements,
  passed: string[],
): SandboxHistoryEntry[] {
  return Array.from({ length: count }, (_, historyIndex) => {
    const testId = `demo-${athleteId}-${historyIndex + 1}`;
    const submittedAt = new Date(Date.UTC(2026, 0, 10 + historyIndex * 12, 9)).toISOString();
    const answers: PendingAnswer[] = DEMO_ANSWER_PROMPTS.map((prompt, answerIndex) => {
      const selectedOption = (answerIndex + historyIndex) % prompt.options.length;
      return {
        id: `${testId}-answer-${answerIndex + 1}`,
        scenarioId: `${testId}-scenario-${answerIndex + 1}`,
        athleteId,
        athleteName: "匿名運動員",
        title: prompt.title,
        roleTag: requirements.roleId,
        question: prompt.question,
        options: prompt.options,
        selectedOption,
        customAnswer: "",
        answerText: prompt.options[selectedOption] ?? "",
        submittedAt,
        testId,
        decisionSeconds: 12 + answerIndex * 4 + historyIndex,
      };
    });
    const sample = calculateRoleFit([], requirements, passed, athleteId);
    return {
      id: testId,
      athleteId,
      submittedAt,
      requirements,
      answers,
      analysis: {
        ...sample,
        isSample: false,
        answerCount: answers.length,
        averageDecisionSeconds: Math.round(
          answers.reduce((sum, answer) => sum + (answer.decisionSeconds ?? 0), 0) / answers.length,
        ),
        validAnswerCount: answers.length,
        validAnswerRatio: 1,
        analysisEligible: true,
      },
    };
  });
}

function createDemoMatchRecord(
  athleteId: string,
  jobId: string,
  status: MatchRecord["status"],
): MatchRecord {
  const job = DEFAULT_ENTERPRISE_JOBS.find((item) => item.id === jobId);
  if (!job) throw new Error(`Unknown demo job: ${jobId}`);
  const updatedAt = "2026-02-01T10:00:00.000Z";
  return {
    id: `demo-match-${athleteId}-${jobId}`,
    athleteId,
    jobId,
    jobTitle: job.title,
    company: job.company,
    matchScore: athleteId === "SH-041" ? 94 : 86,
    reasons: ["職能基準相符", "具可驗證的訓練紀錄"],
    status,
    timeline: [
      { status: "推薦職缺", updatedAt, note: "示範帳號初始推薦紀錄" },
      {
        status,
        updatedAt,
        note: status === "已錄取" ? "錄取確認，待到職" : "示範帳號初始媒合狀態",
      },
    ],
    source: "recommended",
    authorization: { profile: true, sandbox: true, courses: true },
  };
}

function migrateLegacyAthleteState(raw: string): PersistedState {
  const legacy = parseStoredState(raw);
  const seed = createDemoAccountState(DEFAULT_DEMO_ACCOUNT_ID);
  const mergeRequestsByOwner = new Map(
    seed.requests.map((request) => [`${request.athleteId}:${request.company}`, request]),
  );
  for (const request of legacy.requests) {
    mergeRequestsByOwner.set(`${request.athleteId}:${request.company}`, request);
  }
  return {
    ...seed,
    ...legacy,
    badges: mergeById([seed.badges, legacy.badges]),
    passed: [...new Set([...seed.passed, ...legacy.passed])],
    pendingAnswers: mergeById([seed.pendingAnswers, legacy.pendingAnswers]),
    sandboxHistory: mergeById([seed.sandboxHistory, legacy.sandboxHistory]),
    matchRecords: mergeById([seed.matchRecords, legacy.matchRecords]),
    resumeExperiences: mergeById([seed.resumeExperiences, legacy.resumeExperiences]),
    professionalCredentials: mergeById([
      seed.professionalCredentials,
      legacy.professionalCredentials,
    ]),
    requests: [...mergeRequestsByOwner.values()],
    courseProgress: { ...seed.courseProgress, ...legacy.courseProgress },
    athleteProfile: legacy.athleteProfile ?? seed.athleteProfile,
  };
}

export function createDemoAccountState(accountId: string): PersistedState {
  const state = initialState();
  const account = getDemoAccount(accountId);
  if (account.type === "enterprise") {
    const jobs = DEFAULT_ENTERPRISE_JOBS.filter((job) => job.company === account.companyName);
    state.enterpriseJobs = jobs;
    state.jobRequirements =
      accountId === "enterprise-dongneng"
        ? DEMO_JOB_REQUIREMENTS["job-sports-marketing"]!
        : accountId === "enterprise-yongfeng"
          ? DEMO_JOB_REQUIREMENTS["job-general-affairs"]!
          : DEMO_JOB_REQUIREMENTS["job-executive-secretary"]!;
    state.pipeline =
      accountId === "enterprise-xinghai"
        ? [
            { athleteId: "SH-012", stage: "reviewing", updatedAt: DEMO_PIPELINE_UPDATED_AT },
            { athleteId: "SH-056", stage: "pending", updatedAt: DEMO_PIPELINE_UPDATED_AT },
          ]
        : accountId === "enterprise-dongneng"
          ? [{ athleteId: "SH-041", stage: "reviewing", updatedAt: DEMO_PIPELINE_UPDATED_AT }]
          : [
              { athleteId: "SH-028", stage: "reviewing", updatedAt: DEMO_PIPELINE_UPDATED_AT },
              {
                athleteId: "SH-056",
                stage: "hired",
                pivotCourse: "pm",
                updatedAt: DEMO_PIPELINE_UPDATED_AT,
              },
            ];
    state.requests = [];
    state.matchRecords = [];
    return state;
  }

  const athleteId = getAthleteIdFromDemoAccount(accountId);
  const athlete = ATHLETES.find((item) => item.id === athleteId);
  if (!athlete) throw new Error(`Unknown demo athlete: ${athleteId}`);
  const passed = athleteId === "SH-028" ? ["brand", "sales"] : athleteId === "SH-056" ? ["pm"] : [];
  const courseProgress =
    athleteId === "SH-012"
      ? { pm: 25, coach: 58 }
      : athleteId === "SH-028"
        ? { brand: 100, sales: 100 }
        : athleteId === "SH-056"
          ? { pm: 100, coach: 62 }
          : { brand: 68, pm: 35 };
  const defaultJobId =
    athleteId === "SH-041"
      ? "job-sports-marketing"
      : athleteId === "SH-028"
        ? "job-document-manager"
        : athleteId === "SH-056"
          ? "job-general-affairs"
          : "job-executive-secretary";
  const requirements = DEMO_JOB_REQUIREMENTS[defaultJobId] ?? DEFAULT_JOB_REQUIREMENTS;
  const experienceByAthlete: Record<string, ResumeExperience[]> = {
    "SH-028": [
      {
        id: "demo-experience-SH-028",
        name: "全國大專運動會紀錄組志工",
        role: "賽事紀錄組",
        period: "2023–2025",
        action: "負責檢錄名單、賽程異動與成績資料核對，協助工作人員即時更新資訊。",
        result: "完成 12 場賽事資料整理，交接紀錄零缺漏。",
        dimensions: ["流程規範與細緻度", "資訊敏感與向上對齊"],
      },
    ],
    "SH-041": [
      {
        id: "demo-experience-SH-041",
        name: "校隊隊長與賽事籌備總召",
        role: "田徑校隊隊長",
        period: "2022–2026",
        action: "統整隊員訓練需求、協調場地與賽務單位，安排校內邀請賽分工及宣傳節奏。",
        result: "帶領 18 人團隊完成賽事籌備，吸引 300 位觀眾到場。",
        dimensions: ["自主推進與跨部門溝通", "動態協調應變", "活動執行與跨部門協作"],
      },
    ],
  };
  state.exp = athlete.exp;
  state.passed = passed;
  state.courseProgress = courseProgress;
  state.athleteProfile = {
    sport: athlete.sport,
    position: athlete.position,
    years: 10,
    leadershipYears: athleteId === "SH-041" ? 3 : athleteId === "SH-012" ? 2 : 1,
    highestLevel: experienceByAthlete[athleteId]?.[0]?.name ?? "全國大專運動會參賽選手",
    bio: athleteId === "SH-041" ? "擅長帶領團隊、快速決策與跨單位推進賽事專案。" : "",
  };
  state.resumeExperiences = experienceByAthlete[athleteId] ?? [];
  state.professionalCredentials =
    athleteId === "SH-028"
      ? [
          {
            id: "demo-credential-SH-028-1",
            name: "Google 數據分析證照",
            issuer: "Google",
            obtainedAt: "2025-08-15",
            credentialUrl: "",
          },
          {
            id: "demo-credential-SH-028-2",
            name: "B2B 業務開發微證書",
            issuer: "SecondHalf 訓練農場",
            obtainedAt: "2025-09-10",
            credentialUrl: "",
          },
        ]
      : [];
  const historyCount = athleteId === "SH-028" || athleteId === "SH-056" ? 2 : 1;
  state.sandboxHistory = createDemoSandboxHistory(athleteId, historyCount, requirements, passed);
  state.pendingAnswers = state.sandboxHistory.flatMap((entry) => entry.answers);
  state.activeSandboxTestId = state.sandboxHistory[0]?.id ?? null;
  state.sandboxExamIds = state.sandboxHistory[0]?.answers.map((answer) => answer.scenarioId) ?? [];
  state.jobRequirements = requirements;
  state.enterpriseJobs = DEFAULT_ENTERPRISE_JOBS;
  state.pipeline = [];
  state.requests = [
    {
      id: Number(athleteId.slice(-3)),
      athleteId,
      company:
        athleteId === "SH-041"
          ? "動能整合行銷有限公司"
          : athleteId === "SH-028" || athleteId === "SH-056"
            ? "永豐實業股份有限公司"
            : "星海科技股份有限公司",
      status: "granted",
    },
  ];
  state.matchRecords =
    athleteId === "SH-012"
      ? [createDemoMatchRecord(athleteId, "job-executive-secretary", "評估中")]
      : athleteId === "SH-028"
        ? [createDemoMatchRecord(athleteId, "job-document-manager", "面試中")]
        : athleteId === "SH-041"
          ? [createDemoMatchRecord(athleteId, "job-sports-marketing", "推薦職缺")]
          : [createDemoMatchRecord(athleteId, "job-general-affairs", "已錄取")];
  return state;
}

function loadDemoAccountStates(): Record<string, PersistedState> {
  const states: Record<string, PersistedState> = {};
  const legacyState = localStorage.getItem(STORAGE_KEY);
  for (const account of DEMO_ACCOUNTS) {
    const accountKey = getAccountStorageKey(account.id);
    const saved = localStorage.getItem(accountKey);
    const state =
      saved !== null
        ? parseStoredState(saved)
        : account.id === DEFAULT_DEMO_ACCOUNT_ID && legacyState !== null
          ? migrateLegacyAthleteState(legacyState)
          : createDemoAccountState(account.id);
    states[account.id] = state;
    if (saved === null) localStorage.setItem(accountKey, JSON.stringify(state));
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(states[DEFAULT_DEMO_ACCOUNT_ID]));
  return states;
}

function mergeById<T extends { id: string }>(lists: T[][]): T[] {
  const merged = new Map<string, T>();
  for (const items of lists) {
    for (const item of items) merged.set(item.id, item);
  }
  return [...merged.values()];
}

function latestMatchUpdate(record: MatchRecord) {
  return record.timeline.at(-1)?.updatedAt ?? "";
}

function mergeMatchRecords(states: PersistedState[]) {
  const merged = new Map<string, MatchRecord>();
  for (const state of states) {
    for (const record of state.matchRecords) {
      const previous = merged.get(record.id);
      if (!previous || latestMatchUpdate(record) >= latestMatchUpdate(previous)) {
        merged.set(record.id, record);
      }
    }
  }
  return [...merged.values()].sort((a, b) =>
    latestMatchUpdate(b).localeCompare(latestMatchUpdate(a)),
  );
}

function mergeRequests(states: PersistedState[]) {
  const merged = new Map<string, DataRequest>();
  for (const state of states) {
    for (const request of state.requests) {
      const normalizedRequest =
        request.athleteId === "SH-012" &&
        request.company === "星海科技股份有限公司" &&
        request.status === "pending"
          ? { ...request, status: "granted" as const }
          : request;
      const key = `${normalizedRequest.athleteId}:${normalizedRequest.company}`;
      const previous = merged.get(key);
      if (!previous || normalizedRequest.status !== "pending") merged.set(key, normalizedRequest);
      else if (!merged.has(key)) merged.set(key, normalizedRequest);
    }
  }
  return [...merged.values()];
}

function mergeNotifications(states: PersistedState[]) {
  const merged = new Map<string, AppNotification>();
  for (const state of states) {
    for (const notification of state.notifications) {
      const previous = merged.get(notification.id);
      if (!previous || notification.read) merged.set(notification.id, notification);
    }
  }
  return [...merged.values()];
}

type Store = PersistedState & {
  hydrated: boolean;
  storageError: boolean;
  toast: string | null;
  activeDemoAccountId: string;
  activeDemoAccount: (typeof DEMO_ACCOUNTS)[number];
  activeAthleteId: string | null;
  demoAthleteStates: Record<string, PersistedState>;
  showToast: (message: string) => void;
  setActiveDemoAccount: (accountId: string) => boolean;
  resetDemoData: () => boolean;
  setIsFirstVisit: (value: boolean) => void;
  addExp: (n: number) => void;
  addBadge: (badge: Badge) => void;
  setRequestStatus: (id: number, status: DataRequest["status"]) => void;
  requestAccess: (athleteId: string) => void;
  selectSandbox: (tab: string) => void;
  answerSandbox: (key: string, answer: number) => void;
  rerouteSandbox: () => void;
  bookMentor: (id: number, slot: string) => void;
  completeCourse: (badge: Badge, courseId: string) => void;
  reviewMentor: (id: number) => void;
  addScenario: (scenario: Scenario) => void;
  updateScenario: (scenario: Scenario) => void;
  deleteScenario: (id: string) => void;
  submitSandboxAnswer: (
    answer: Omit<PendingAnswer, "id" | "athleteId" | "athleteName" | "submittedAt" | "testId">,
  ) => void;
  clearSandboxAttempt: () => void;
  submitSandboxTest: (
    answers: Array<
      Omit<PendingAnswer, "id" | "athleteId" | "athleteName" | "submittedAt" | "testId">
    >,
    testId: string,
  ) => void;
  decideEvaluation: (
    answer: PendingAnswer,
    score: number,
    comment: string,
    decision: EnterpriseEvaluation["decision"],
    pivotRole?: string,
  ) => void;
  decideTestEvaluation: (
    testId: string,
    score: number,
    comment: string,
    decision: EnterpriseEvaluation["decision"],
    pivotRole?: string,
  ) => void;
  addFollowUpQuestion: (scenario: Scenario) => void;
  activateLearningPlan: (role: string) => void;
  markNotificationRead: (id: string) => void;
  setCourseProgress: (courseId: string, progress: number) => void;
  acceptCourseAssignment: (courseId: string) => void;
  setCoachAccount: (id: CoachAccountId | null) => void;
  setAthleteProfile: (profile: AthleteProfile) => void;
  saveResumeExperience: (experience: ResumeExperience) => void;
  deleteResumeExperience: (id: string) => void;
  saveProfessionalCredential: (credential: ProfessionalCredential) => void;
  deleteProfessionalCredential: (id: string) => void;
  setJobRequirements: (requirements: JobRequirements) => void;
  applyForJob: (
    job: { id: string; title: string; company: string },
    matchScore: number,
    reasons: string[],
    authorization?: { profile: boolean; sandbox: boolean; courses: boolean },
  ) => void;
  inviteAthleteToJob: (
    athleteId: string,
    job: { id: string; title: string; company: string },
    matchScore: number,
    reasons: string[],
  ) => void;
  updateMatchStatus: (recordId: string, status: MatchTrackingStatus, note?: string) => void;
  setPipelineStage: (
    athleteId: string,
    stage: PipelineCandidate["stage"],
    pivotCourse?: string,
    pivotMessage?: string,
  ) => void;
};
const Ctx = createContext<Store | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) {
  const [accountStates, setAccountStates] = useState<Record<string, PersistedState>>({
    [DEFAULT_DEMO_ACCOUNT_ID]: initialState(),
  });
  const [activeDemoAccountId, setActiveDemoAccountId] = useState(DEFAULT_DEMO_ACCOUNT_ID);
  const [hydrated, setHydrated] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeDemoAccountIdRef = useRef(DEFAULT_DEMO_ACCOUNT_ID);
  const state = accountStates[activeDemoAccountId] ?? initialState();

  useEffect(() => {
    try {
      const states = loadDemoAccountStates();
      const savedAccountId = localStorage.getItem(ACTIVE_DEMO_ACCOUNT_KEY);
      const activeId = DEMO_ACCOUNTS.some((account) => account.id === savedAccountId)
        ? savedAccountId!
        : DEFAULT_DEMO_ACCOUNT_ID;
      activeDemoAccountIdRef.current = activeId;
      setAccountStates(states);
      setActiveDemoAccountId(activeId);
      localStorage.setItem(ACTIVE_DEMO_ACCOUNT_KEY, activeId);
    } catch {
      setStorageError(true);
    }
    setHydrated(true);
    const sync = (e: StorageEvent) => {
      if (e.key === ACTIVE_DEMO_ACCOUNT_KEY && e.newValue) {
        if (DEMO_ACCOUNTS.some((account) => account.id === e.newValue)) {
          activeDemoAccountIdRef.current = e.newValue;
          setActiveDemoAccountId(e.newValue);
        }
        return;
      }
      if (e.key === null) {
        try {
          const states = loadDemoAccountStates();
          const savedAccountId = localStorage.getItem(ACTIVE_DEMO_ACCOUNT_KEY);
          const activeId = DEMO_ACCOUNTS.some((account) => account.id === savedAccountId)
            ? savedAccountId!
            : DEFAULT_DEMO_ACCOUNT_ID;
          activeDemoAccountIdRef.current = activeId;
          setAccountStates(states);
          setActiveDemoAccountId(activeId);
        } catch {
          setStorageError(true);
        }
        return;
      }
      if (e.key === STORAGE_KEY) {
        if (activeDemoAccountIdRef.current === DEFAULT_DEMO_ACCOUNT_ID) {
          setAccountStates((previous) => ({
            ...previous,
            [DEFAULT_DEMO_ACCOUNT_ID]: parseStoredState(e.newValue),
          }));
        }
        return;
      }
      if (e.key.startsWith(ACCOUNT_STORAGE_PREFIX)) {
        const accountId = e.key.slice(ACCOUNT_STORAGE_PREFIX.length);
        if (DEMO_ACCOUNTS.some((account) => account.id === accountId)) {
          setAccountStates((previous) => ({
            ...previous,
            [accountId]: e.newValue
              ? parseStoredState(e.newValue)
              : createDemoAccountState(accountId),
          }));
        }
      }
    };
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("storage", sync);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  const update = (fn: (s: PersistedState) => PersistedState) => {
    if (!hydrated) return;
    const accountId = activeDemoAccountIdRef.current;
    setAccountStates((previous) => {
      let latest = previous[accountId] ?? createDemoAccountState(accountId);
      try {
        const raw =
          localStorage.getItem(getAccountStorageKey(accountId)) ??
          (accountId === DEFAULT_DEMO_ACCOUNT_ID ? localStorage.getItem(STORAGE_KEY) : null);
        if (raw) latest = parseStoredState(raw);
      } catch {
        /* Keep in-memory state when storage is unavailable. */
      }
      const next = fn(latest);
      try {
        localStorage.setItem(getAccountStorageKey(accountId), JSON.stringify(next));
        if (accountId === DEFAULT_DEMO_ACCOUNT_ID) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        }
      } catch {
        setStorageError(true);
      }
      return { ...previous, [accountId]: next };
    });
  };
  const setActiveDemoAccount = (accountId: string) => {
    if (!DEMO_ACCOUNTS.some((account) => account.id === accountId)) return false;
    try {
      localStorage.setItem(ACTIVE_DEMO_ACCOUNT_KEY, accountId);
    } catch {
      setStorageError(true);
      return false;
    }
    activeDemoAccountIdRef.current = accountId;
    setActiveDemoAccountId(accountId);
    return true;
  };
  const resetDemoData = () => {
    const freshStates = Object.fromEntries(
      DEMO_ACCOUNTS.map((account) => [account.id, createDemoAccountState(account.id)]),
    ) as Record<string, PersistedState>;
    try {
      for (const account of DEMO_ACCOUNTS) {
        localStorage.setItem(
          getAccountStorageKey(account.id),
          JSON.stringify(freshStates[account.id]),
        );
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(freshStates[DEFAULT_DEMO_ACCOUNT_ID]));
    } catch {
      setStorageError(true);
      return false;
    }
    setStorageError(false);
    setAccountStates(freshStates);
    return true;
  };
  const showToast = (message: string) => {
    if (timer.current) clearTimeout(timer.current);
    setToast(message);
    timer.current = setTimeout(() => setToast(null), 3800);
  };
  const notification = (
    title: string,
    message: string,
    target: string,
    kind: AppNotification["kind"],
    athleteId = getAthleteIdFromDemoAccount(activeDemoAccountIdRef.current),
    company?: string,
  ): AppNotification => ({
    id: crypto.randomUUID(),
    title,
    message,
    createdAt: new Date().toISOString(),
    target,
    read: false,
    kind,
    athleteId,
    ...(company ? { company } : {}),
  });
  const activeDemoAccount = getDemoAccount(activeDemoAccountId);
  const activeAthleteId =
    activeDemoAccount.type === "athlete" ? getAthleteIdFromDemoAccount(activeDemoAccountId) : null;
  const demoAthleteStates = useMemo(
    () =>
      Object.fromEntries(
        ATHLETE_DEMO_ACCOUNT_IDS.map((accountId) => [
          getAthleteIdFromDemoAccount(accountId),
          accountStates[accountId] ?? createDemoAccountState(accountId),
        ]),
      ) as Record<string, PersistedState>,
    [accountStates],
  );
  const allStates = useMemo(() => Object.values(accountStates), [accountStates]);
  const allMatchRecords = useMemo(() => mergeMatchRecords(allStates), [allStates]);
  const allRequests = useMemo(() => mergeRequests(allStates), [allStates]);
  const allNotifications = useMemo(() => mergeNotifications(allStates), [allStates]);
  const derivedState = useMemo(() => {
    const pendingAnswers = mergeById(allStates.map((item) => item.pendingAnswers));
    const sandboxHistory = mergeById(allStates.map((item) => item.sandboxHistory));
    const enterpriseEvaluations = mergeById(allStates.map((item) => item.enterpriseEvaluations));
    const sharedScenarios = mergeById(allStates.map((item) => item.scenarios));
    const sharedFollowUpQuestions = mergeById(allStates.map((item) => item.followUpQuestions));
    if (activeDemoAccount.type === "athlete") {
      const athleteId = activeAthleteId ?? "SH-012";
      return {
        ...state,
        scenarios: sharedScenarios.filter((scenario) => scenario.assignedTo === athleteId),
        followUpQuestions: sharedFollowUpQuestions.filter(
          (question) => question.assignedTo === athleteId,
        ),
        pendingAnswers: pendingAnswers.filter((answer) => answer.athleteId === athleteId),
        sandboxHistory: sandboxHistory.filter((entry) => entry.athleteId === athleteId),
        enterpriseEvaluations: enterpriseEvaluations.filter(
          (evaluation) => evaluation.athleteId === athleteId,
        ),
        notifications: allNotifications.filter(
          (notification) => (notification.athleteId ?? "SH-012") === athleteId,
        ),
        requests: allRequests.filter((request) => request.athleteId === athleteId),
        matchRecords: allMatchRecords.filter((record) => record.athleteId === athleteId),
      };
    }
    const companyName = activeDemoAccount.companyName;
    const companyMatches = allMatchRecords.filter((record) => record.company === companyName);
    const companyPipeline = [...state.pipeline];
    for (const record of companyMatches) {
      if (companyPipeline.some((candidate) => candidate.athleteId === record.athleteId)) continue;
      const status = record.status;
      const stage: PipelineCandidate["stage"] =
        status === "已錄取" || status === "已到職"
          ? "hired"
          : status === "建議轉向"
            ? "pivot"
            : status === "推薦職缺"
              ? "pending"
              : "reviewing";
      companyPipeline.push({
        athleteId: record.athleteId,
        stage,
        updatedAt: latestMatchUpdate(record),
      });
    }
    const newCompanyHistories = mergeById(allStates.map((item) => item.sandboxHistory))
      .filter(
        (entry) =>
          !entry.id.startsWith("demo-") &&
          COMPANY_BY_ROLE_ID[entry.requirements.roleId] === companyName,
      )
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    for (const entry of newCompanyHistories) {
      if (companyPipeline.some((candidate) => candidate.athleteId === entry.athleteId)) continue;
      companyPipeline.push({
        athleteId: entry.athleteId,
        stage: "reviewing",
        updatedAt: entry.submittedAt,
      });
    }
    const companyMatchNotifications = companyMatches.map((record) => {
      const latest = record.timeline.at(-1);
      const applicationStatus = ["已應徵", "評估中"].includes(record.status);
      return {
        id: `company-match-${record.id}-${record.status}`,
        title: applicationStatus
          ? "收到匿名職缺申請"
          : record.status === "面試中"
            ? "已建立面試邀請"
            : "媒合狀態已更新",
        message: applicationStatus
          ? `${record.athleteId} 已申請「${record.jobTitle}」。`
          : record.status === "面試中"
            ? `已邀請 ${record.athleteId} 參加「${record.jobTitle}」面試。`
            : `${record.athleteId} 在「${record.jobTitle}」的進度已更新為「${record.status}」。`,
        createdAt: new Date().toISOString(),
        target: "/enterprise/pipeline",
        read: false,
        kind: "request" as const,
        athleteId: record.athleteId,
        company: record.company,
      };
    });
    const mergedCompanyNotifications = [
      ...allNotifications.filter((item) => item.company === companyName),
      ...companyMatchNotifications,
    ].filter(
      (notification, index, list) =>
        list.findIndex(
          (item) => item.title === notification.title && item.message === notification.message,
        ) === index,
    );
    return {
      ...state,
      pendingAnswers,
      sandboxHistory,
      enterpriseEvaluations,
      notifications: mergedCompanyNotifications,
      requests: allRequests.filter((request) => request.company === companyName),
      matchRecords: companyMatches,
      pipeline: companyPipeline,
    };
  }, [
    allMatchRecords,
    allNotifications,
    allRequests,
    allStates,
    activeAthleteId,
    activeDemoAccount,
    state,
  ]);
  return (
    <Ctx.Provider
      value={{
        ...derivedState,
        hydrated,
        storageError,
        toast,
        activeDemoAccountId,
        activeDemoAccount,
        activeAthleteId,
        demoAthleteStates,
        showToast,
        setActiveDemoAccount,
        resetDemoData,
        setIsFirstVisit: (v) => update((s) => ({ ...s, isFirstVisit: v })),
        addExp: (n) => update((s) => ({ ...s, exp: s.exp + n })),
        addBadge: (b) =>
          update((s) => ({
            ...s,
            badges: s.badges.some((x) => x.id === b.id) ? s.badges : [...s.badges, b],
          })),
        setRequestStatus: (id, status) =>
          update((s) => {
            const request = allRequests.find((item) => item.id === id);
            if (!request) return s;
            const updated = { ...request, status };
            return {
              ...s,
              requests: [
                ...s.requests.filter(
                  (item) =>
                    item.athleteId !== request.athleteId || item.company !== request.company,
                ),
                updated,
              ],
            };
          }),
        requestAccess: (athleteId) =>
          update((s) => {
            const company =
              getDemoAccount(activeDemoAccountIdRef.current).companyName ?? "星海科技股份有限公司";
            const alreadyRequested = allRequests.some(
              (r) => r.athleteId === athleteId && r.company === company,
            );
            const alreadyNotified = allNotifications.some(
              (n) => n.kind === "request" && n.message.includes(athleteId),
            );
            if (alreadyRequested && alreadyNotified) return s;
            return {
              ...s,
              requests: alreadyRequested
                ? s.requests
                : [
                    ...s.requests,
                    {
                      id: Math.max(0, ...allRequests.map((r) => r.id)) + 1,
                      athleteId,
                      company,
                      status: "pending",
                    },
                  ],
              notifications: [
                ...s.notifications,
                notification(
                  "企業調閱請求",
                  `${athleteId}：${company}希望調閱您的資料。`,
                  "/athlete#requests",
                  "request",
                  athleteId,
                ),
              ],
            };
          }),
        selectSandbox: (tab) => update((s) => ({ ...s, sandbox: { ...s.sandbox, tab } })),
        answerSandbox: (key, answer) =>
          update((s) =>
            s.sandbox.answers[key] !== undefined
              ? s
              : {
                  ...s,
                  exp: s.exp + 20,
                  sandbox: { ...s.sandbox, answers: { ...s.sandbox.answers, [key]: answer } },
                },
          ),
        rerouteSandbox: () =>
          update((s) => ({
            ...s,
            sandbox: { ...s.sandbox, tabs: ["front", "sales", "ops"], tab: "front" },
          })),
        bookMentor: (id, slot) =>
          update((s) => ({
            ...s,
            bookings: { ...s.bookings, [id]: slot },
            notifications: [
              ...s.notifications,
              notification(
                "導師預約已確認",
                `您的導師預約時段為 ${slot}。`,
                "/athlete/mentors",
                "booking",
              ),
            ],
          })),
        completeCourse: (badge, courseId) =>
          update((s) => {
            if (s.passed.includes(courseId)) return s;
            let badges = s.badges.some((existing) => existing.id === badge.id)
              ? s.badges
              : [...s.badges, badge];
            if (
              courseId === "pm" &&
              !badges.some((existing) => existing.id === "propivot-bronze")
            ) {
              badges = [
                ...badges,
                { id: "propivot-bronze", name: "ProPivot 銅牌徽章", icon: "🥉" },
              ];
            }
            const hasInterviewPromise = courseId === "pm" || courseId === "sales";
            const promiseBadge: Badge = {
              id: `interview-${courseId}`,
              name: `${getDemoAccount(activeDemoAccountIdRef.current).companyName ?? "SecondHalf 合作企業"}保障面試憑證`,
              icon: "🎟️",
            };
            return {
              ...s,
              exp: s.exp + 150,
              passed: [...s.passed, courseId],
              courseProgress: { ...s.courseProgress, [courseId]: 100 },
              badges:
                hasInterviewPromise && !badges.some((existing) => existing.id === promiseBadge.id)
                  ? [...badges, promiseBadge]
                  : badges,
            };
          }),
        reviewMentor: (id) =>
          update((s) =>
            s.reviewed.includes(id) ? s : { ...s, exp: s.exp + 50, reviewed: [...s.reviewed, id] },
          ),
        addScenario: (scenario) =>
          update((s) => {
            const assignedScenario =
              getDemoAccount(activeDemoAccountIdRef.current).type === "enterprise"
                ? { ...scenario, requirements: s.jobRequirements }
                : scenario;
            return { ...s, scenarios: [...s.scenarios, assignedScenario] };
          }),
        updateScenario: (scenario) =>
          update((s) => {
            const updatedScenario =
              getDemoAccount(activeDemoAccountIdRef.current).type === "enterprise"
                ? { ...scenario, requirements: s.jobRequirements }
                : scenario;
            return {
              ...s,
              scenarios: s.scenarios.map((item) =>
                item.id === scenario.id ? updatedScenario : item,
              ),
              followUpQuestions: s.followUpQuestions.map((item) =>
                item.id === scenario.id ? updatedScenario : item,
              ),
            };
          }),
        deleteScenario: (id) =>
          update((s) => ({
            ...s,
            scenarios: s.scenarios.filter((scenario) => scenario.id !== id),
            followUpQuestions: s.followUpQuestions.filter((question) => question.id !== id),
          })),
        submitSandboxAnswer: (answer) => {
          const athleteId = getAthleteIdFromDemoAccount(activeDemoAccountIdRef.current);
          update((s) =>
            s.pendingAnswers.some(
              (item) => item.scenarioId === answer.scenarioId && item.athleteId === athleteId,
            )
              ? s
              : {
                  ...s,
                  exp: s.exp + 20,
                  pendingAnswers: [
                    ...s.pendingAnswers,
                    {
                      ...answer,
                      id: crypto.randomUUID(),
                      athleteId,
                      athleteName: "匿名運動員",
                      submittedAt: new Date().toISOString(),
                      testId: "",
                    },
                  ],
                },
          );
        },
        clearSandboxAttempt: () => {
          const athleteId = getAthleteIdFromDemoAccount(activeDemoAccountIdRef.current);
          update((s) => {
            const latestTestId =
              s.activeSandboxTestId ??
              [...s.pendingAnswers]
                .filter((answer) => answer.athleteId === athleteId && answer.testId)
                .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0]?.testId ??
              "";
            const removedAnswers = latestTestId
              ? s.pendingAnswers.filter(
                  (answer) => answer.athleteId === athleteId && answer.testId === latestTestId,
                )
              : [];
            const removedIds = new Set(removedAnswers.map((answer) => answer.id));
            const expReward = removedAnswers.length * 20;
            return {
              ...s,
              exp: Math.max(0, s.exp - expReward),
              activeSandboxTestId: null,
              sandboxExamIds: [],
              pendingAnswers: s.pendingAnswers.filter(
                (answer) => !(answer.athleteId === athleteId && answer.testId === latestTestId),
              ),
              enterpriseEvaluations: s.enterpriseEvaluations.filter(
                (evaluation) => !removedIds.has(evaluation.pendingAnswerId),
              ),
            };
          });
        },
        submitSandboxTest: (answers, testId) => {
          const athleteId = getAthleteIdFromDemoAccount(activeDemoAccountIdRef.current);
          update((s) => {
            if (
              s.pendingAnswers.some((answer) => answer.testId === testId) ||
              s.sandboxHistory.some((entry) => entry.id === testId)
            )
              return s;
            const validAnswers = answers.filter(
              (answer) =>
                answer.selectedOption !== null ||
                validateCustomAnswer(answer.customAnswer || answer.answerText) === null,
            );
            if (validAnswers.length === 0) return s;
            const submittedAt = new Date().toISOString();
            const submittedAnswers = validAnswers.map((answer) => ({
              ...answer,
              id: crypto.randomUUID(),
              athleteId,
              athleteName: "匿名運動員",
              submittedAt,
              testId,
            }));
            const dispatchedRequirements = validAnswers
              .map(
                (answer) =>
                  allStates
                    .flatMap((accountState) => accountState.scenarios)
                    .find((scenario) => scenario.id === answer.scenarioId)?.requirements,
              )
              .find((requirements) => requirements !== undefined);
            const requirements = dispatchedRequirements ?? s.jobRequirements;
            const historyEntry: SandboxHistoryEntry = {
              id: testId,
              athleteId,
              submittedAt,
              requirements,
              answers: submittedAnswers,
              analysis: calculateRoleFit(submittedAnswers, requirements, s.passed, athleteId),
            };
            return {
              ...s,
              exp: s.exp + validAnswers.length * 20,
              activeSandboxTestId: testId,
              sandboxExamIds: validAnswers.map((answer) => answer.scenarioId),
              pendingAnswers: [...s.pendingAnswers, ...submittedAnswers],
              sandboxHistory: [historyEntry, ...s.sandboxHistory],
            };
          });
        },
        decideEvaluation: (answer, score, comment, decision, pivotRole) =>
          update((s) => {
            const previous = s.enterpriseEvaluations.find((e) => e.pendingAnswerId === answer.id);
            const evaluation: EnterpriseEvaluation = {
              id: previous?.id ?? crypto.randomUUID(),
              pendingAnswerId: answer.id,
              athleteId: answer.athleteId,
              roleTag: answer.roleTag,
              score,
              comment,
              decision,
              ...(pivotRole ? { pivotRole } : {}),
              createdAt: new Date().toISOString(),
            };
            const evaluations = previous
              ? s.enterpriseEvaluations.map((e) => (e.id === previous.id ? evaluation : e))
              : [...s.enterpriseEvaluations, evaluation];
            const outcome =
              decision === "interview"
                ? `企業已邀請您面試「${answer.roleTag}」職位。`
                : decision === "pivot"
                  ? `經過沙盒實戰，企業發現您的特質在「${pivotRole ?? "新職位"}」職位能發揮更大潛力！已為您重新導航並推薦專屬課程。`
                  : "企業已為您追加一題進階情境，完成後即可繼續評估。";
            return {
              ...s,
              enterpriseEvaluations: evaluations,
              notifications: [
                ...s.notifications,
                notification(
                  decision === "interview"
                    ? "🎉 面試通知"
                    : decision === "pivot"
                      ? "💡 職涯轉向建議"
                      : "📝 已追加情境題",
                  outcome,
                  "/athlete#offers",
                  "evaluation",
                  answer.athleteId,
                ),
              ],
            };
          }),
        decideTestEvaluation: (testId, score, comment, decision, pivotRole) =>
          update((s) => {
            const answers = s.pendingAnswers.filter((answer) => answer.testId === testId);
            if (answers.length === 0) return s;
            const now = new Date().toISOString();
            const evaluations = [...s.enterpriseEvaluations];
            for (const answer of answers) {
              const previousIndex = evaluations.findIndex(
                (evaluation) => evaluation.pendingAnswerId === answer.id,
              );
              const evaluation: EnterpriseEvaluation = {
                id: previousIndex >= 0 ? evaluations[previousIndex]!.id : crypto.randomUUID(),
                pendingAnswerId: answer.id,
                athleteId: answer.athleteId,
                roleTag: answer.roleTag,
                score,
                comment,
                decision,
                ...(pivotRole ? { pivotRole } : {}),
                createdAt: now,
              };
              if (previousIndex >= 0) evaluations[previousIndex] = evaluation;
              else evaluations.push(evaluation);
            }
            const role = pivotRole ?? answers[0]?.roleTag ?? "適配職位";
            const outcome =
              decision === "interview"
                ? `企業已完成綜合沙盒評量，邀請您面試「${role}」職位。`
                : decision === "pivot"
                  ? `經過沙盒實戰，企業發現您的特質在「${role}」職位能發揮更大潛力！已為您重新導航並推薦專屬課程。`
                  : "企業已完成初步閱卷，並為您追加進階情境題。";
            return {
              ...s,
              enterpriseEvaluations: evaluations,
              notifications: [
                ...s.notifications,
                notification(
                  decision === "interview"
                    ? "🎉 面試通知"
                    : decision === "pivot"
                      ? "💡 職涯轉向建議"
                      : "📝 已追加情境題",
                  outcome,
                  "/athlete#offers",
                  "evaluation",
                  answers[0]?.athleteId ?? "SH-012",
                ),
              ],
            };
          }),
        addFollowUpQuestion: (scenario) =>
          update((s) => {
            const assignedScenario =
              getDemoAccount(activeDemoAccountIdRef.current).type === "enterprise"
                ? { ...scenario, requirements: s.jobRequirements }
                : scenario;
            return {
              ...s,
              followUpQuestions: [...s.followUpQuestions, assignedScenario],
              scenarios: [...s.scenarios, assignedScenario],
            };
          }),
        activateLearningPlan: (role) =>
          update((s) =>
            s.learningPlans.some((p) => p.role === role && p.active)
              ? s
              : {
                  ...s,
                  learningPlans: [
                    ...s.learningPlans,
                    {
                      id: crypto.randomUUID(),
                      role,
                      courseIds:
                        role.includes("行銷") || role.includes("Marketing")
                          ? ["brand", "data"]
                          : role.includes("業務") ||
                              role.includes("Business") ||
                              role.includes("拓展") ||
                              role.includes("Partnership")
                            ? ["sales", "coach"]
                            : ["pm", "coach"],
                      mentorId:
                        role.includes("行銷") || role.includes("Marketing")
                          ? 4
                          : role.includes("業務") ||
                              role.includes("Business") ||
                              role.includes("拓展") ||
                              role.includes("Partnership")
                            ? 2
                            : 1,
                      active: true,
                      createdAt: new Date().toISOString(),
                    },
                  ],
                },
          ),
        markNotificationRead: (id) =>
          update((s) => {
            const notification = allNotifications.find((item) => item.id === id);
            if (!notification || notification.read) return s;
            return {
              ...s,
              notifications: [
                ...s.notifications.filter((item) => item.id !== id),
                { ...notification, read: true },
              ],
            };
          }),
        setCourseProgress: (courseId, progress) =>
          update((s) =>
            s.passed.includes(courseId)
              ? s
              : {
                  ...s,
                  courseProgress: {
                    ...s.courseProgress,
                    [courseId]: Math.max(
                      s.courseProgress[courseId] ?? 0,
                      Math.min(100, Math.max(0, Math.round(progress))),
                    ),
                  },
                },
          ),
        acceptCourseAssignment: (courseId) =>
          update((s) => ({
            ...s,
            acceptedAssignments: s.acceptedAssignments.includes(courseId)
              ? s.acceptedAssignments
              : [...s.acceptedAssignments, courseId],
          })),
        setCoachAccount: (id) => update((s) => ({ ...s, coachAccountId: id })),
        setAthleteProfile: (athleteProfile) => update((s) => ({ ...s, athleteProfile })),
        saveResumeExperience: (experience) =>
          update((s) => ({
            ...s,
            resumeExperiences: s.resumeExperiences.some((item) => item.id === experience.id)
              ? s.resumeExperiences.map((item) => (item.id === experience.id ? experience : item))
              : [...s.resumeExperiences, experience],
          })),
        deleteResumeExperience: (id) =>
          update((s) => ({
            ...s,
            resumeExperiences: s.resumeExperiences.filter((item) => item.id !== id),
          })),
        saveProfessionalCredential: (credential) =>
          update((s) => ({
            ...s,
            professionalCredentials: s.professionalCredentials.some(
              (item) => item.id === credential.id,
            )
              ? s.professionalCredentials.map((item) =>
                  item.id === credential.id ? credential : item,
                )
              : [...s.professionalCredentials, credential],
          })),
        deleteProfessionalCredential: (id) =>
          update((s) => ({
            ...s,
            professionalCredentials: s.professionalCredentials.filter((item) => item.id !== id),
          })),
        setJobRequirements: (jobRequirements) => update((s) => ({ ...s, jobRequirements })),
        applyForJob: (
          job,
          matchScore,
          reasons,
          authorization = { profile: true, sandbox: true, courses: true },
        ) => {
          const athleteId = activeAthleteId ?? "SH-012";
          update((s) => {
            const existing = allMatchRecords.find(
              (record) => record.athleteId === athleteId && record.jobId === job.id,
            );
            const now = new Date().toISOString();
            if (existing) {
              if (["已應徵", "評估中", "面試中", "已錄取", "已到職"].includes(existing.status))
                return s;
              const applied: MatchRecord = {
                ...existing,
                status: "已應徵",
                timeline: [
                  ...existing.timeline,
                  { status: "已應徵", updatedAt: now, note: "運動員透過匿名履歷一鍵投遞" },
                ],
                authorization,
              };
              return {
                ...s,
                matchRecords: [
                  ...s.matchRecords.filter((record) => record.id !== existing.id),
                  applied,
                ],
                notifications: [
                  ...s.notifications,
                  notification(
                    "收到匿名職缺申請",
                    `${athleteId} 已申請「${job.title}」。`,
                    "/enterprise/pipeline",
                    "request",
                    athleteId,
                    job.company,
                  ),
                ],
              };
            }
            const record: MatchRecord = {
              id: crypto.randomUUID(),
              athleteId,
              jobId: job.id,
              jobTitle: job.title,
              company: job.company,
              matchScore,
              reasons,
              status: "已應徵",
              timeline: [
                { status: "推薦職缺", updatedAt: now, note: "系統依雙向匹配機制推薦職缺" },
                { status: "已應徵", updatedAt: now, note: "運動員透過匿名履歷一鍵投遞" },
              ],
              source: "recommended",
              authorization,
            };
            return {
              ...s,
              matchRecords: [...s.matchRecords, record],
              pipeline: s.pipeline.some((candidate) => candidate.athleteId === athleteId)
                ? s.pipeline
                : [...s.pipeline, { athleteId, stage: "reviewing", updatedAt: now }],
              notifications: [
                ...s.notifications,
                notification(
                  "應徵已送出",
                  `您已匿名投遞「${job.title}」。企業端招募管線已新增案件。`,
                  "/athlete#matching",
                  "evaluation",
                  athleteId,
                  job.company,
                ),
                notification(
                  "收到匿名職缺申請",
                  `${athleteId} 已申請「${job.title}」。`,
                  "/enterprise/pipeline",
                  "request",
                  athleteId,
                  job.company,
                ),
              ],
            };
          });
        },
        inviteAthleteToJob: (athleteId, job, matchScore, reasons) =>
          update((s) => {
            const now = new Date().toISOString();
            const existing = allMatchRecords.find(
              (record) => record.athleteId === athleteId && record.jobId === job.id,
            );
            if (existing) {
              if (["面試中", "已錄取", "已到職"].includes(existing.status)) return s;
              const updated: MatchRecord = {
                ...existing,
                status: "面試中",
                timeline: [
                  ...existing.timeline,
                  { status: "面試中", updatedAt: now, note: "企業發送面試邀請" },
                ],
              };
              return {
                ...s,
                matchRecords: [
                  ...s.matchRecords.filter((record) => record.id !== existing.id),
                  updated,
                ],
                notifications: [
                  ...s.notifications,
                  notification(
                    "面試邀請",
                    `${job.company}邀請您參加「${job.title}」面試。`,
                    "/athlete#matching",
                    "evaluation",
                    athleteId,
                    job.company,
                  ),
                  notification(
                    "已建立面試邀請",
                    `已邀請 ${athleteId} 參加「${job.title}」面試。`,
                    "/enterprise/pipeline",
                    "evaluation",
                    athleteId,
                    job.company,
                  ),
                ],
              };
            }
            const record: MatchRecord = {
              id: crypto.randomUUID(),
              athleteId,
              jobId: job.id,
              jobTitle: job.title,
              company: job.company,
              matchScore,
              reasons,
              status: "面試中",
              timeline: [
                { status: "推薦職缺", updatedAt: now, note: "企業依匹配度推薦人才" },
                { status: "面試中", updatedAt: now, note: "企業發送面試邀請" },
              ],
              source: "interview",
              authorization: { profile: true, sandbox: true, courses: true },
            };
            return {
              ...s,
              matchRecords: [...s.matchRecords, record],
              pipeline: s.pipeline.some((candidate) => candidate.athleteId === athleteId)
                ? s.pipeline
                : [...s.pipeline, { athleteId, stage: "reviewing", updatedAt: now }],
              notifications: [
                ...s.notifications,
                notification(
                  "面試邀請",
                  `${job.company}邀請您參加「${job.title}」面試。`,
                  "/athlete#matching",
                  "evaluation",
                  athleteId,
                  job.company,
                ),
                notification(
                  "已建立面試邀請",
                  `已邀請 ${athleteId} 參加「${job.title}」面試。`,
                  "/enterprise/pipeline",
                  "evaluation",
                  athleteId,
                  job.company,
                ),
              ],
            };
          }),
        updateMatchStatus: (recordId, status, note) =>
          update((s) => {
            const now = new Date().toISOString();
            const record = allMatchRecords.find((item) => item.id === recordId);
            if (!record) return s;
            const updated: MatchRecord = {
              ...record,
              status,
              timeline: [
                ...record.timeline,
                { status, updatedAt: now, note: note?.trim() || `媒合狀態更新為「${status}」` },
              ],
            };
            const legacyStage =
              status === "已錄取" || status === "已到職"
                ? "hired"
                : status === "建議轉向"
                  ? "pivot"
                  : status === "面試中"
                    ? "reviewing"
                    : "reviewing";
            return {
              ...s,
              matchRecords: [...s.matchRecords.filter((item) => item.id !== recordId), updated],
              pipeline: s.pipeline.map((candidate) =>
                candidate.athleteId === record.athleteId
                  ? { ...candidate, stage: legacyStage, updatedAt: now }
                  : candidate,
              ),
              notifications: [
                ...s.notifications,
                notification(
                  "媒合進度更新",
                  `「${record.jobTitle}」目前狀態已更新為「${status}」。`,
                  "/athlete#matching",
                  "evaluation",
                  record.athleteId,
                  record.company,
                ),
                notification(
                  "媒合狀態已更新",
                  `${record.athleteId} 在「${record.jobTitle}」的進度已更新為「${status}」。`,
                  "/enterprise/pipeline",
                  "evaluation",
                  record.athleteId,
                  record.company,
                ),
              ],
            };
          }),
        setPipelineStage: (athleteId, stage, pivotCourse, pivotMessage) =>
          update((s) => {
            const now = new Date().toISOString();
            const updatedCandidate = {
              athleteId,
              stage,
              ...(pivotCourse ? { pivotCourse } : {}),
              updatedAt: now,
            };
            const found = s.pipeline.some((candidate) => candidate.athleteId === athleteId);
            const pipeline = found
              ? s.pipeline.map((candidate) =>
                  candidate.athleteId === athleteId ? updatedCandidate : candidate,
                )
              : [...s.pipeline, updatedCandidate];
            if (stage !== "pivot" || !pivotCourse) return { ...s, pipeline };
            const courseNames: Record<string, string> = {
              pm: "敏捷專案管理實戰",
              sales: "B2B 業務開發攻略",
              data: "Google 數據分析證照班",
              coach: "企業教練與團隊引導",
              brand: "運動品牌行銷入門",
            };
            const courseName = courseNames[pivotCourse] ?? "推薦微課程";
            return {
              ...s,
              pipeline,
              notifications: [
                ...s.notifications,
                notification(
                  "企業職涯培訓建議",
                  `${pivotMessage?.trim() || `${getDemoAccount(activeDemoAccountIdRef.current).companyName ?? "企業"}建議您進修「${courseName}」，為下一階段職涯累積實力。`}`,
                  "/athlete/farm",
                  "evaluation",
                  athleteId,
                  getDemoAccount(activeDemoAccountIdRef.current).companyName,
                ),
              ],
            };
          }),
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useStore outside provider");
  return c;
}
