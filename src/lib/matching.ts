export type JobWeightKey = "dynamic" | "information" | "process" | "initiative";

export type EnterpriseJob = {
  id: string;
  title: string;
  company: string;
  targetRole: string;
  weights: Record<JobWeightKey, number>;
  courseIds: string[];
  courseNames: string[];
  summary: string;
};

export type MatchTimelineEntry = {
  status: MatchTrackingStatus;
  updatedAt: string;
  note: string;
};

export type MatchTrackingStatus =
  | "推薦職缺"
  | "已應徵"
  | "評估中"
  | "面試中"
  | "已錄取"
  | "已到職"
  | "建議轉向";

export type MatchTrackingRecord = {
  id: string;
  athleteId: string;
  jobId: string;
  jobTitle: string;
  company: string;
  matchScore: number;
  reasons: string[];
  status: MatchTrackingStatus;
  timeline: MatchTimelineEntry[];
  source: "recommended" | "interview";
};

export const DEFAULT_ENTERPRISE_JOBS: EnterpriseJob[] = [
  {
    id: "job-executive-secretary",
    title: "高階主管秘書",
    company: "星海科技股份有限公司",
    targetRole: "行政／總務／法務",
    weights: { dynamic: 28, information: 30, process: 28, initiative: 14 },
    courseIds: ["pm", "coach"],
    courseNames: ["敏捷專案管理實戰", "企業教練與團隊引導"],
    summary: "支援主管決策、會議排程與機密資料管理。",
  },
  {
    id: "job-sports-marketing",
    title: "運動賽事行銷專員",
    company: "動能整合行銷有限公司",
    targetRole: "行銷／品牌／活動",
    weights: { dynamic: 24, information: 24, process: 18, initiative: 34 },
    courseIds: ["brand", "sales"],
    courseNames: ["運動品牌行銷入門", "B2B 業務開發攻略"],
    summary: "規劃賽事內容、品牌合作與活動成效分析。",
  },
  {
    id: "job-operations",
    title: "營運專案協調",
    company: "星海科技股份有限公司",
    targetRole: "營運／專案協調",
    weights: { dynamic: 35, information: 20, process: 25, initiative: 20 },
    courseIds: ["pm", "coach"],
    courseNames: ["敏捷專案管理實戰", "企業教練與團隊引導"],
    summary: "串接營運節點、處理突發變動並推進跨部門專案。",
  },
  {
    id: "job-event-planning",
    title: "活動企劃",
    company: "動能整合行銷有限公司",
    targetRole: "活動企劃／賽事執行",
    weights: { dynamic: 28, information: 18, process: 22, initiative: 32 },
    courseIds: ["brand", "pm"],
    courseNames: ["運動品牌行銷入門", "敏捷專案管理實戰"],
    summary: "統籌運動賽事活動、合作夥伴與現場執行。",
  },
  {
    id: "job-general-affairs",
    title: "總務行政專員",
    company: "永豐實業股份有限公司",
    targetRole: "總務／行政管理",
    weights: { dynamic: 20, information: 24, process: 40, initiative: 16 },
    courseIds: ["data", "pm"],
    courseNames: ["Google 數據分析證照班", "敏捷專案管理實戰"],
    summary: "負責資產採購、行政流程與永續營運支援。",
  },
  {
    id: "job-document-manager",
    title: "文件管理師",
    company: "永豐實業股份有限公司",
    targetRole: "文件管理／流程稽核",
    weights: { dynamic: 14, information: 26, process: 46, initiative: 14 },
    courseIds: ["data", "pmp"],
    courseNames: ["Google 數據分析證照班", "PMP 國際證照衝刺"],
    summary: "維護文件版本、稽核紀錄與資訊存取流程。",
  },
];

export type MatchInput = {
  athleteId: string;
  sandboxRoleShare: number;
  behaviorScores: Record<JobWeightKey, number>;
  passedCourseIds: string[];
  courseProgress: Record<string, number>;
  resumeProfileComplete: number;
};

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

export function calculateJobMatch(job: EnterpriseJob, input: MatchInput) {
  const weightedBehavior = (
    ["dynamic", "information", "process", "initiative"] as JobWeightKey[]
  ).reduce((sum, key) => sum + ((input.behaviorScores[key] ?? 50) * job.weights[key]) / 100, 0);

  const sandboxScore = clamp(input.sandboxRoleShare * 0.65 + weightedBehavior * 0.35);

  const courseScore = job.courseIds.length
    ? job.courseIds.reduce((sum, courseId) => {
        const completed = input.passedCourseIds.includes(courseId);
        const progress = input.courseProgress[courseId] ?? 0;
        return sum + (completed ? 100 : progress);
      }, 0) / job.courseIds.length
    : 0;

  const finalScore = clamp(sandboxScore * 0.5 + courseScore * 0.3 + input.resumeProfileComplete * 0.2);
  const reasons: string[] = [];

  const topBehavior = (["dynamic", "information", "process", "initiative"] as JobWeightKey[]).sort(
    (a, b) => (input.behaviorScores[b] ?? 0) - (input.behaviorScores[a] ?? 0),
  )[0] ?? "dynamic";
  const labels: Record<JobWeightKey, string> = {
    dynamic: "動態協調",
    information: "資訊敏感",
    process: "流程規範",
    initiative: "自主推進",
  };
  if ((input.behaviorScores[topBehavior] ?? 0) >= 70) {
    reasons.push(`${labels[topBehavior]}指標達標`);
  }

  const completedJobCourses = job.courseIds.filter((courseId) => input.passedCourseIds.includes(courseId));
  if (completedJobCourses.length > 0) {
    reasons.push(`已完成對應微課程（${completedJobCourses.length}/${job.courseIds.length}）`);
  } else if (job.courseIds.some((courseId) => (input.courseProgress[courseId] ?? 0) >= 50)) {
    reasons.push("對應微課程進行中，可補足關鍵證據");
  }

  if (input.resumeProfileComplete >= 80) {
    reasons.push("職涯履歷資料完整度良好");
  }
  if (input.sandboxRoleShare >= 60) {
    reasons.push("職能沙盒細分職務比例高度相符");
  }
  if (reasons.length === 0) reasons.push("依職能比例、課程紀錄與履歷完整度綜合推薦");

  return { score: finalScore, reasons };
}
