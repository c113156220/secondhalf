import type { PendingAnswer } from "@/lib/store";
import { summarizeValidAnswers } from "@/lib/answer-validation";

export const BEHAVIOR_DIMENSIONS = [
  "動態協調應變",
  "資訊敏感與向上對齊",
  "流程規範與細緻度",
  "自主推進與跨部門溝通",
] as const;

export type BehaviorDimension = (typeof BEHAVIOR_DIMENSIONS)[number];
export type RoleFamilyId = "administration" | "marketing-project" | "business-hr";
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
  validAnswerCount: number;
  validAnswerRatio: number;
  analysisEligible: boolean;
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
      {
        id: "admin-officer",
        name: "行政人員",
        familyId: "administration",
        weights: weights([0.55, 0.65, 0.82, 0.55]),
        gaps: ["公文處理與會議支援", "行政系統操作"],
        courses: ["data", "pm"],
      },
      {
        id: "admin-manager",
        name: "行政主管",
        familyId: "administration",
        weights: weights([0.75, 0.8, 0.78, 0.92]),
        gaps: ["行政制度設計", "跨部門資源協調"],
        courses: ["pm", "coach"],
      },
    ],
  },
  "marketing-project": {
    name: "行銷／專案類",
    roles: [
      {
        id: "project-coordinator",
        name: "營運專案協調",
        familyId: "marketing-project",
        weights: weights([0.9, 0.75, 0.65, 0.9]),
        gaps: ["專案排程工具", "會議追蹤紀錄"],
        courses: ["pm"],
      },
      {
        id: "marketing-planner",
        name: "社群企劃",
        familyId: "marketing-project",
        weights: weights([0.55, 0.55, 0.6, 0.85]),
        gaps: ["受眾洞察與成效指標", "內容企劃實作"],
        courses: ["brand", "data"],
      },
      {
        id: "partnership-executive",
        name: "行政支援",
        familyId: "marketing-project",
        weights: weights([0.7, 0.75, 0.45, 0.95]),
        gaps: ["合作提案與商務談判", "客戶關係管理"],
        courses: ["sales"],
      },
      {
        id: "campaign-operations",
        name: "活動行銷專員",
        familyId: "marketing-project",
        weights: weights([0.85, 0.5, 0.85, 0.7]),
        gaps: ["活動預算與廠商管理", "風險檢核表"],
        courses: ["pm", "brand"],
      },
    ],
  },
  "business-hr": {
    name: "經營／人資類",
    roles: [
      {
        id: "people-operations",
        name: "人資／人事專員",
        familyId: "business-hr",
        weights: weights([0.55, 0.85, 0.8, 0.65]),
        gaps: ["勞動法規與人事流程", "人資資料分析"],
        courses: ["data", "coach"],
      },
      {
        id: "recruiting-coordinator",
        name: "招募／人才發展專員",
        familyId: "business-hr",
        weights: weights([0.75, 0.8, 0.65, 0.85]),
        gaps: ["結構化面談與人才評估", "招募管道管理"],
        courses: ["coach", "sales"],
      },
      {
        id: "business-operations",
        name: "經營管理／營運專員",
        familyId: "business-hr",
        weights: weights([0.8, 0.8, 0.75, 0.85]),
        gaps: ["營運指標拆解", "管理報表與改善追蹤"],
        courses: ["pm", "data"],
      },
    ],
  },
};

export const DEFAULT_JOB_REQUIREMENTS: JobRequirements = {
  familyId: "administration",
  roleId: "secretary",
  weights: weights([90, 90, 55, 80]),
  pressure: { scheduleChanges: true, confidentiality: true, limitedResources: false },
};

// 數字越大，占比差距越明顯。
const SHARE_SHARPNESS = 8;

const OPTION_BEHAVIOR: RoleWeights[] = [
  weights([0.9, 0.82, 0.68, 0.9]),
  weights([0.66, 0.58, 0.58, 0.64]),
  weights([0.38, 0.52, 0.86, 0.4]),
  weights([0.55, 0.55, 0.55, 0.55]),
];

const SAMPLE_PERCENTAGES: Record<string, number> = {
  secretary: 42,
  "admin-assistant": 28,
  "office-manager": 18,
  "document-controller": 12,
  "admin-officer": 0,
  "admin-manager": 0,
  "project-coordinator": 40,
  "marketing-planner": 30,
  "partnership-executive": 18,
  "campaign-operations": 12,
  "people-operations": 38,
  "recruiting-coordinator": 34,
  "business-operations": 28,
};

const SAMPLE_PROFILE_SHARES: Record<string, Record<string, number>> = {
  "SH-012": {
    secretary: 48,
    "admin-assistant": 18,
    "office-manager": 24,
    "document-controller": 10,
    "admin-officer": 0,
    "admin-manager": 0,
    "project-coordinator": 34,
    "marketing-planner": 28,
    "partnership-executive": 21,
    "campaign-operations": 17,
    "people-operations": 36,
    "recruiting-coordinator": 34,
    "business-operations": 30,
  },
  "SH-028": {
    secretary: 8,
    "admin-assistant": 45,
    "office-manager": 14,
    "document-controller": 33,
    "admin-officer": 0,
    "admin-manager": 0,
    "project-coordinator": 28,
    "marketing-planner": 20,
    "partnership-executive": 22,
    "campaign-operations": 30,
    "people-operations": 24,
    "recruiting-coordinator": 42,
    "business-operations": 34,
  },
  "SH-041": {
    secretary: 16,
    "admin-assistant": 12,
    "office-manager": 23,
    "document-controller": 11,
    "admin-officer": 13,
    "admin-manager": 25,
    "project-coordinator": 29,
    "marketing-planner": 13,
    "partnership-executive": 7,
    "campaign-operations": 51,
    "people-operations": 32,
    "recruiting-coordinator": 28,
    "business-operations": 40,
  },
  "SH-056": {
    secretary: 31,
    "admin-assistant": 15,
    "office-manager": 44,
    "document-controller": 10,
    "admin-officer": 0,
    "admin-manager": 0,
    "project-coordinator": 31,
    "marketing-planner": 21,
    "partnership-executive": 26,
    "campaign-operations": 22,
    "people-operations": 28,
    "recruiting-coordinator": 30,
    "business-operations": 42,
  },
};

const SAMPLE_PROFILE_BEHAVIOR: Record<string, RoleWeights> = {
  "SH-012": weights([0.88, 0.82, 0.65, 0.8]),
  "SH-028": weights([0.62, 0.78, 0.92, 0.64]),
  "SH-041": weights([0.85, 0.74, 0.6, 0.91]),
  "SH-056": weights([0.86, 0.89, 0.76, 0.79]),
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function averageBehavior(answers: PendingAnswer[]): RoleWeights {
  const totals = weights([0, 0, 0, 0]);
  for (const answer of answers) {
    const vector = textAnswerBehavior(
      answer.answerText,
      answer.selectedOption === null
        ? OPTION_BEHAVIOR[3]!
        : (OPTION_BEHAVIOR[answer.selectedOption] ?? OPTION_BEHAVIOR[3]!),
    );
    const seconds = answer.decisionSeconds;
    for (const dimension of BEHAVIOR_DIMENSIONS) {
      let value = vector[dimension];
      if (seconds !== undefined && dimension === "動態協調應變")
        value += seconds < 10 ? -0.04 : seconds > 45 ? 0.04 : 0;
      if (seconds !== undefined && dimension === "流程規範與細緻度")
        value += seconds > 45 ? 0.04 : seconds < 10 ? -0.02 : 0;
      totals[dimension] += clamp(value, 0.2, 1);
    }
  }
  for (const dimension of BEHAVIOR_DIMENSIONS) totals[dimension] /= answers.length;
  return totals;
}

function textAnswerBehavior(text: string, fallback: RoleWeights): RoleWeights {
  const normalized = text.toLocaleLowerCase();
  const cues: Array<[BehaviorDimension, string[], string[]]> = [
    [
      "動態協調應變",
      ["協調", "調整", "備案", "應變", "優先", "替代", "突發", "安排"],
      ["等待", "死守", "不變", "取消"],
    ],
    [
      "資訊敏感與向上對齊",
      ["確認", "資訊", "回報", "同步", "主管", "風險", "保密", "紀錄"],
      ["隱瞞", "不回報", "不確認"],
    ],
    [
      "流程規範與細緻度",
      ["流程", "檢查", "核對", "表單", "文件", "步驟", "追蹤", "細節"],
      ["略過", "不檢查", "不記錄"],
    ],
    [
      "自主推進與跨部門溝通",
      ["主動", "跨部門", "聯繫", "溝通", "提出", "推進", "合作", "方案"],
      ["等待指示", "交由", "不處理"],
    ],
  ];
  const evidence = cues.map(([dimension, positive, negative]) => {
    const positiveCount = positive.filter((keyword) => normalized.includes(keyword)).length;
    const negativeCount = negative.filter((keyword) => normalized.includes(keyword)).length;
    return {
      dimension,
      positiveCount,
      negativeCount,
      value: clamp(0.45 + positiveCount * 0.12 - negativeCount * 0.1, 0.2, 1),
    };
  });
  if (evidence.every((item) => item.positiveCount === 0 && item.negativeCount === 0)) {
    return fallback;
  }
  return Object.fromEntries(
    evidence.map(({ dimension, value }) => [dimension, value]),
  ) as RoleWeights;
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
  sampleAthleteId?: string,
): RoleFitResult {
  const family = ROLE_FAMILIES[requirements.familyId] ?? ROLE_FAMILIES.administration;
  const roles = family.roles;
  const validity = summarizeValidAnswers(answers);
  const usableAnswers = validity.validAnswers;
  const isSample = answers.length === 0;
  const behavior = isSample
    ? (SAMPLE_PROFILE_BEHAVIOR[sampleAthleteId ?? "SH-012"] ?? weights([0.7, 0.7, 0.7, 0.7]))
    : validity.eligible
      ? averageBehavior(usableAnswers)
      : weights([0.55, 0.55, 0.55, 0.55]);
  const demandTotal =
    BEHAVIOR_DIMENSIONS.reduce((sum, key) => sum + Math.max(0, requirements.weights[key]), 0) || 1;
  const profileShares = SAMPLE_PROFILE_SHARES[sampleAthleteId ?? "SH-012"];
  const roleScores = roles.map((role) => {
    // 適配度 = 1 − 運動員各維度與職務理想樣貌的加權平均差距（企業需求權重越高，差距越重要）。
    const score =
      1 -
      BEHAVIOR_DIMENSIONS.reduce(
        (sum, key) =>
          sum + Math.abs(behavior[key] - role.weights[key]) * Math.max(0, requirements.weights[key]),
        0,
      ) /
        demandTotal;
    const sampleShare = profileShares?.[role.id] ?? SAMPLE_PERCENTAGES[role.id];
    return { id: role.id, score: isSample && sampleShare !== undefined ? sampleShare : score };
  });
  const normalizedShares = isSample
    ? (Object.fromEntries(
        roles.map((role) => [
          role.id,
          profileShares?.[role.id] ?? SAMPLE_PERCENTAGES[role.id] ?? Math.floor(100 / roles.length),
        ]),
      ) as Record<string, number>)
    : // 用指數放大差距再正規化成占比，避免不同作答都落在接近平均的占比。
      normalizedPercentages(
        roleScores.map((item) => ({ id: item.id, score: Math.exp(SHARE_SHARPNESS * item.score) })),
      );
  const shares = normalizedShares;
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
    usableAnswers.length > 0 && usableAnswers.some((answer) => answer.decisionSeconds !== undefined)
      ? Math.round(
          usableAnswers.reduce((sum, answer) => sum + (answer.decisionSeconds ?? 0), 0) /
            usableAnswers.length,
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
    validAnswerCount: validity.validCount,
    validAnswerRatio: validity.validRatio,
    analysisEligible: validity.eligible,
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
