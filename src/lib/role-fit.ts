import type { PendingAnswer } from "@/lib/store";

export const BEHAVIOR_DIMENSIONS = [
  "動態協調應變",
  "資訊敏感與向上對齊",
  "流程規範與細緻度",
  "自主推進與跨部門溝通",
] as const;

export type BehaviorDimension = (typeof BEHAVIOR_DIMENSIONS)[number];
export type RoleFamilyId = "administration" | "marketing-project";
export type RoleWeights = Record<BehaviorDimension, number>;

export interface JobRequirements {
  familyId: RoleFamilyId;
  roleId: string;
  weights: RoleWeights;
  pressure: { scheduleChanges: boolean; confidentiality: boolean; limitedResources: boolean };
}

export interface RoleDefinition {
  id: string;
  name: string;
  familyId: RoleFamilyId;
  weights: RoleWeights;
  gaps: string[];
  courses: string[];
}

export interface RoleFitItem extends RoleDefinition {
  score: number;
  percentage: number;
  preparation: number;
  interviewUnlocked: boolean;
}

export interface RoleFitResult {
  familyName: string;
  behavior: RoleWeights;
  roles: RoleFitItem[];
  isSample: boolean;
  answerCount: number;
  averageDecisionSeconds: number | null;
  communicationTendency: string;
}

const weights = (values: [number, number, number, number]): RoleWeights => ({
  動態協調應變: values[0],
  資訊敏感與向上對齊: values[1],
  流程規範與細緻度: values[2],
  自主推進與跨部門溝通: values[3],
});

export const ROLE_FAMILIES: Record<RoleFamilyId, { name: string; roles: RoleDefinition[] }> = {
  administration: {
    name: "行政／總務／法務類",
    roles: [
      {
        id: "secretary",
        name: "秘書",
        familyId: "administration",
        weights: weights([0.9, 0.9, 0.55, 0.8]),
        gaps: ["商務書信格式", "會議紀要與排程工具"],
        courses: ["pm", "coach"],
      },
      {
        id: "admin-assistant",
        name: "行政助理",
        familyId: "administration",
        weights: weights([0.55, 0.6, 0.85, 0.65]),
        gaps: ["公文與表單流程", "試算表整理"],
        courses: ["data", "pm"],
      },
      {
        id: "office-manager",
        name: "總務",
        familyId: "administration",
        weights: weights([0.75, 0.55, 0.8, 0.7]),
        gaps: ["採購與資產管理", "供應商追蹤"],
        courses: ["pm", "data"],
      },
      {
        id: "document-controller",
        name: "文件管理師",
        familyId: "administration",
        weights: weights([0.25, 0.8, 0.95, 0.45]),
        gaps: ["版本控管與檔案命名", "文件稽核流程"],
        courses: ["data"],
      },
    ],
  },
  "marketing-project": {
    name: "行銷／專案類",
    roles: [
      {
        id: "project-coordinator",
        name: "專案協調",
        familyId: "marketing-project",
        weights: weights([0.9, 0.75, 0.65, 0.9]),
        gaps: ["專案排程工具", "會議追蹤紀錄"],
        courses: ["pm"],
      },
      {
        id: "marketing-planner",
        name: "行銷企劃",
        familyId: "marketing-project",
        weights: weights([0.55, 0.55, 0.6, 0.85]),
        gaps: ["受眾洞察與成效指標", "內容企劃實作"],
        courses: ["brand", "data"],
      },
      {
        id: "partnership-executive",
        name: "異業合作專員",
        familyId: "marketing-project",
        weights: weights([0.7, 0.75, 0.45, 0.95]),
        gaps: ["合作提案與商務談判", "客戶關係管理"],
        courses: ["sales"],
      },
      {
        id: "campaign-operations",
        name: "活動執行",
        familyId: "marketing-project",
        weights: weights([0.85, 0.5, 0.85, 0.7]),
        gaps: ["活動預算與廠商管理", "風險檢核表"],
        courses: ["pm", "brand"],
      },
    ],
  },
};

export const DEFAULT_JOB_REQUIREMENTS: JobRequirements = {
  familyId: "administration",
  roleId: "secretary",
  weights: weights([75, 80, 55, 70]),
  pressure: { scheduleChanges: true, confidentiality: true, limitedResources: false },
};

const OPTION_BEHAVIOR: RoleWeights[] = [
  weights([0.9, 0.82, 0.68, 0.9]),
  weights([0.66, 0.58, 0.58, 0.64]),
  weights([0.38, 0.52, 0.86, 0.4]),
  weights([0.55, 0.55, 0.55, 0.55]),
];

const SAMPLE_PERCENTAGES: Record<string, number> = {
  secretary: 50,
  "admin-assistant": 20,
  "office-manager": 15,
  "document-controller": 15,
  "project-coordinator": 40,
  "marketing-planner": 30,
  "partnership-executive": 18,
  "campaign-operations": 12,
};

// 數字越大，占比差距越明顯。
const SHARE_SHARPNESS = 8;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function averageBehavior(answers: PendingAnswer[]): RoleWeights {
  const totals = weights([0, 0, 0, 0]);
  for (const answer of answers) {
    const vector = OPTION_BEHAVIOR[answer.selectedOption ?? 3] ?? OPTION_BEHAVIOR[3]!;
    const seconds = answer.decisionSeconds;
    for (const dimension of BEHAVIOR_DIMENSIONS) {
      let value = vector[dimension];
      if (seconds !== undefined && dimension === "動態協調應變")
        value += seconds < 20 ? 0.04 : seconds > 90 ? -0.03 : 0;
      if (seconds !== undefined && dimension === "流程規範與細緻度")
        value += seconds > 90 ? 0.04 : 0;
      totals[dimension] += clamp(value, 0.2, 1);
    }
  }
  for (const dimension of BEHAVIOR_DIMENSIONS) totals[dimension] /= answers.length;
  return totals;
}

function normalizedPercentages(raw: Array<{ id: string; score: number }>) {
  const total = raw.reduce((sum, item) => sum + item.score, 0) || 1;
  const floors = raw.map((item) => ({ id: item.id, value: (item.score / total) * 100 }));
  const rounded = floors.map((item) => Math.floor(item.value));
  let remainder = 100 - rounded.reduce((sum, value) => sum + value, 0);
  const order = floors
    .map((item, index) => ({ index, fraction: item.value - rounded[index]! }))
    .sort((a, b) => b.fraction - a.fraction);
  for (const item of order) {
    if (remainder <= 0) break;
    rounded[item.index]! += 1;
    remainder -= 1;
  }
  return Object.fromEntries(raw.map((item, index) => [item.id, rounded[index]!])) as Record<
    string,
    number
  >;
}

export function calculateRoleFit(
  answers: PendingAnswer[],
  requirements: JobRequirements = DEFAULT_JOB_REQUIREMENTS,
  completedCourseIds: string[] = [],
): RoleFitResult {
  const family = ROLE_FAMILIES[requirements.familyId] ?? ROLE_FAMILIES.administration;
  const roles = family.roles;
  const isSample = answers.length === 0;
  const behavior = isSample ? weights([0.82, 0.78, 0.58, 0.8]) : averageBehavior(answers);
  const demandTotal =
    BEHAVIOR_DIMENSIONS.reduce((sum, key) => sum + Math.max(0, requirements.weights[key]), 0) || 1;
  // 適配度 = 1 − 運動員各維度與職務理想樣貌的加權平均差距（企業需求權重越高，差距越重要）。
  const roleScores = roles.map((role) => {
    const score =
      1 -
      BEHAVIOR_DIMENSIONS.reduce(
        (sum, key) =>
          sum + Math.abs(behavior[key] - role.weights[key]) * Math.max(0, requirements.weights[key]),
        0,
      ) /
        demandTotal;
    return { id: role.id, score: isSample ? (SAMPLE_PERCENTAGES[role.id] ?? score) : score };
  });
  // 用指數放大差距再正規化成占比，避免不同作答都落在各 25% 附近。
  const shares = isSample
    ? (Object.fromEntries(
        roles.map((role) => [
          role.id,
          SAMPLE_PERCENTAGES[role.id] ?? Math.floor(100 / roles.length),
        ]),
      ) as Record<string, number>)
    : normalizedPercentages(
        roleScores.map((item) => ({ id: item.id, score: Math.exp(SHARE_SHARPNESS * item.score) })),
      );
  const maxScore = Math.max(...roleScores.map((item) => item.score));
  const resultRoles = roles
    .map((role) => {
      const score = roleScores.find((item) => item.id === role.id)?.score ?? 0;
      const courseCount = role.courses.filter((courseId) =>
        completedCourseIds.includes(courseId),
      ).length;
      const preparation = clamp(Math.round(score * 100 + courseCount * 8), 0, 100);
      return {
        ...role,
        score: Math.round(score * 100),
        percentage: shares[role.id] ?? 0,
        preparation,
        interviewUnlocked: preparation >= 75 && courseCount > 0,
      };
    })
    .sort((a, b) => b.percentage - a.percentage);
  const averageDecisionSeconds =
    answers.length > 0 && answers.some((answer) => answer.decisionSeconds !== undefined)
      ? Math.round(
          answers.reduce((sum, answer) => sum + (answer.decisionSeconds ?? 0), 0) / answers.length,
        )
      : null;
  const collaboration = behavior["自主推進與跨部門溝通"];

  return {
    familyName: family.name,
    behavior,
    roles: resultRoles,
    isSample,
    answerCount: answers.length,
    averageDecisionSeconds,
    communicationTendency:
      collaboration >= 0.72
        ? "主動同步、協調共識"
        : collaboration >= 0.52
          ? "依情境合作並回報"
          : "傾向先獨立處理再回報",
  };
}

export function getRoleFitAnswers<T extends PendingAnswer>(
  answers: T[],
  athleteId: string,
  testId?: string,
) {
  const selected = answers.filter(
    (answer) => answer.athleteId === athleteId && (!testId || answer.testId === testId),
  );
  if (testId) return selected.sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  const latestTest = selected.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0]?.testId;
  return latestTest
    ? selected
        .filter((answer) => answer.testId === latestTest)
        .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))
    : [];
}
