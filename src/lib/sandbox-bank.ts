import type { PendingAnswer, Scenario } from "@/lib/store";

export const SANDBOX_DEPARTMENTS = [
  "品牌暨策略行銷 (Brand & Strategic Marketing)",
  "商務開發與策略合作 (Business Development & Strategic Partnerships)",
  "產品策略與專案運營 (Product Strategy & Project Operations)",
  "企業營運與組織發展 (Corporate Operations & Organizational Development)",
  "客戶體驗與價值管理 (Customer Experience & Value Management)",
] as const;

export const SANDBOX_QUESTION_BANK: Scenario[] = [
  {
    id: "bank-brand-launch",
    title: "新品上市與品牌定位",
    role: SANDBOX_DEPARTMENTS[0],
    roleTag: SANDBOX_DEPARTMENTS[0],
    question:
      "新品運動手環上市在即，試用者覺得功能不錯但記不住品牌特色。你會如何設計上市溝通，讓目標客群理解它的獨特價值？",
    options: [
      "先釐清核心客群與使用情境，測試不同主張後再集中投放",
      "增加曝光頻率與折扣，快速拉高短期聲量",
      "整理產品規格，製作完整功能介紹一次說明",
    ],
    assignedTo: "SH-012",
    isFollowUp: false,
  },
  {
    id: "bank-brand-crisis",
    title: "品牌聲量與突發議題",
    role: SANDBOX_DEPARTMENTS[0],
    roleTag: SANDBOX_DEPARTMENTS[0],
    question: "社群上出現對產品續航力的負面討論，轉貼速度超出預期。你會如何回應並維護品牌信任？",
    options: [
      "先確認事實與影響範圍，公開說明處理進度並持續更新",
      "先請客服逐一私訊留言者，暫不公開回覆",
      "快速發布促銷活動，將討論焦點帶回新品優惠",
    ],
    assignedTo: "SH-012",
    isFollowUp: false,
  },
  {
    id: "bank-business-partner",
    title: "策略合作與資源交換",
    role: SANDBOX_DEPARTMENTS[1],
    roleTag: SANDBOX_DEPARTMENTS[1],
    question:
      "潛在通路夥伴願意合作，但希望取得較高分潤且要求獨家。你會如何推進談判並評估合作價值？",
    options: [
      "盤點雙方目標、成本與可交換資源，提出分階段合作方案",
      "先接受獨家條件，取得通路後再尋求調整",
      "直接拒絕，避免任何合作限制",
    ],
    assignedTo: "SH-012",
    isFollowUp: false,
  },
  {
    id: "bank-business-pipeline",
    title: "商務開發管線優先級",
    role: SANDBOX_DEPARTMENTS[1],
    roleTag: SANDBOX_DEPARTMENTS[1],
    question:
      "本季只剩兩週，團隊同時追蹤多個潛在客戶，其中一個大案長期未回覆。你會如何配置時間與下一步？",
    options: [
      "依需求成熟度、策略價值及決策時程排序，安排明確跟進節奏",
      "把最多時間投注在金額最大的案子等待回覆",
      "每個客戶平均分配時間，維持接觸頻率",
    ],
    assignedTo: "SH-012",
    isFollowUp: false,
  },
  {
    id: "bank-product-scope",
    title: "產品優先級與需求取捨",
    role: SANDBOX_DEPARTMENTS[2],
    roleTag: SANDBOX_DEPARTMENTS[2],
    question:
      "產品上線前兩週，工程團隊回報進度落後 30%，同時有多項新需求進入。你會如何重新安排範圍與時程？",
    options: [
      "以使用者價值和風險排序，先確保核心流程可用並同步利害關係人",
      "要求團隊加班完成全部需求，不更動原計畫",
      "先延後整個專案，等需求完全穩定再重新排程",
    ],
    assignedTo: "SH-012",
    isFollowUp: false,
  },
  {
    id: "bank-product-disagreement",
    title: "跨職能團隊意見整合",
    role: SANDBOX_DEPARTMENTS[2],
    roleTag: SANDBOX_DEPARTMENTS[2],
    question: "設計與工程團隊對功能方案各持己見，時程又不允許持續爭論。你會如何促成決策？",
    options: [
      "回到共同目標與使用者證據，列出取捨並設定決策期限",
      "由職級最高的人直接決定，避免後續討論",
      "先讓雙方各做一版，最後再選擇",
    ],
    assignedTo: "SH-012",
    isFollowUp: false,
  },
  {
    id: "bank-ops-delay",
    title: "供應商延遲與備援管理",
    role: SANDBOX_DEPARTMENTS[3],
    roleTag: SANDBOX_DEPARTMENTS[3],
    question: "活動前一天主要供應商通知設備延遲，可能影響現場服務。你會如何處理並降低營運風險？",
    options: [
      "確認缺口與影響，啟動備援供應商並同步現場替代方案",
      "等待供應商自行解決，避免重複投入成本",
      "通知所有參與者活動取消，待下次再辦",
    ],
    assignedTo: "SH-012",
    isFollowUp: false,
  },
  {
    id: "bank-ops-capacity",
    title: "旺季人力與流程安排",
    role: SANDBOX_DEPARTMENTS[3],
    roleTag: SANDBOX_DEPARTMENTS[3],
    question:
      "旺季訂單量突然增加一倍，現有人力已接近負荷上限。你會如何在服務品質與團隊負擔間取得平衡？",
    options: [
      "先找出瓶頸與優先訂單，調整排程並協調短期支援",
      "要求所有人延長工時直到訂單清空",
      "暫停接單，等人力完全補足再恢復服務",
    ],
    assignedTo: "SH-012",
    isFollowUp: false,
  },
  {
    id: "bank-customer-complaint",
    title: "客戶客訴與服務補救",
    role: SANDBOX_DEPARTMENTS[4],
    roleTag: SANDBOX_DEPARTMENTS[4],
    question:
      "重要客戶因問題重複發生而表達不滿，並表示可能終止合作。你會如何處理當下關係並避免再發？",
    options: [
      "先承接影響並確認需求，提出修復時程與後續預防措施",
      "立即提供折扣，希望客戶先不要離開",
      "說明問題不是自己團隊造成，請客戶聯繫其他窗口",
    ],
    assignedTo: "SH-012",
    isFollowUp: false,
  },
  {
    id: "bank-customer-feedback",
    title: "客戶回饋與產品改善",
    role: SANDBOX_DEPARTMENTS[4],
    roleTag: SANDBOX_DEPARTMENTS[4],
    question:
      "多位客戶提出相似需求，但產品團隊本季已排定開發計畫。你會如何將回饋轉化為可行的改善決策？",
    options: [
      "整理回饋頻率、客戶影響與商業價值，和產品團隊共同評估",
      "承諾客戶下個版本一定推出，先穩住關係",
      "將所有需求原文轉寄產品團隊，後續交由他們處理",
    ],
    assignedTo: "SH-012",
    isFollowUp: false,
  },
];

const LEGACY_ROLE_MAP: Record<string, string> = {
  行銷: SANDBOX_DEPARTMENTS[0],
  業務拓展: SANDBOX_DEPARTMENTS[1],
  前線業務拓展: SANDBOX_DEPARTMENTS[1],
  "領導者 (PM)": SANDBOX_DEPARTMENTS[2],
  "產品／專案管理": SANDBOX_DEPARTMENTS[2],
  "後勤 (營運)": SANDBOX_DEPARTMENTS[3],
  "企業營運與組織發展": SANDBOX_DEPARTMENTS[3],
  "企業營運與組織發展 (Corporate Operations & Organizational Development)": SANDBOX_DEPARTMENTS[3],
  營運: SANDBOX_DEPARTMENTS[3],
  營運協作: SANDBOX_DEPARTMENTS[3],
  客戶成功: SANDBOX_DEPARTMENTS[4],
};

function shuffled<T>(items: T[], random: () => number) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex]!, result[index]!];
  }
  return result;
}

export function createComprehensiveExam(
  customScenarios: Scenario[] = [],
  random = Math.random,
  athleteId = "SH-012",
): Scenario[] {
  const builtInIds = new Set(SANDBOX_QUESTION_BANK.map((scenario) => scenario.id));
  const pool = [...SANDBOX_QUESTION_BANK, ...customScenarios, ...customScenarios].filter(
    (scenario) =>
      (builtInIds.has(scenario.id) || scenario.assignedTo === athleteId) && !scenario.isFollowUp,
  );
  return SANDBOX_DEPARTMENTS.map((department) => {
    const departmentPool = pool.filter(
      (scenario) =>
        (LEGACY_ROLE_MAP[scenario.roleTag || scenario.role] ??
          (scenario.roleTag || scenario.role)) === department,
    );
    const customPool = departmentPool.filter(
      (scenario) => !SANDBOX_QUESTION_BANK.some((builtIn) => builtIn.id === scenario.id),
    );
    return customPool.length > 0
      ? shuffled(customPool, random)[0]
      : shuffled(departmentPool, random)[0];
  }).filter((scenario): scenario is Scenario => Boolean(scenario));
}

const OPTION_SCORES = [90, 70, 50] as const;

export interface SandboxScoreSuggestion {
  score: number;
  scoredCount: number;
  unscoredCount: number;
  strongestAnswer: PendingAnswer;
  followUpAnswer: PendingAnswer;
  strongestFeedback: string;
  followUpFeedback: string;
  comment: string;
}

export function suggestSandboxScore(answers: PendingAnswer[]): SandboxScoreSuggestion | null {
  const scored = answers.flatMap((answer) => {
    const scenario = SANDBOX_QUESTION_BANK.find((item) => item.id === answer.scenarioId);
    const score = answer.selectedOption === null ? undefined : OPTION_SCORES[answer.selectedOption];
    return scenario && score !== undefined ? [{ answer, score }] : [];
  });

  if (scored.length === 0) return null;

  const strongest = scored.reduce((best, current) => (current.score > best.score ? current : best));
  const followUp = scored.reduce((lowest, current) =>
    current.score < lowest.score ? current : lowest,
  );
  const strongestFeedback = feedbackForScore(strongest.score);
  const followUpFeedback = feedbackForScore(followUp.score);

  return {
    score: Math.round(scored.reduce((total, item) => total + item.score, 0) / scored.length),
    scoredCount: scored.length,
    unscoredCount: answers.length - scored.length,
    strongestAnswer: strongest.answer,
    followUpAnswer: followUp.answer,
    strongestFeedback,
    followUpFeedback,
    comment:
      strongest.answer.id === followUp.answer.id
        ? `評分參考：${strongest.answer.title}—${strongestFeedback}`
        : `表現亮點：${strongest.answer.title}—${strongestFeedback}\n追問方向：${followUp.answer.title}—${followUpFeedback}`,
  };
}

function feedbackForScore(score: number) {
  if (score >= 90)
    return "此選項符合題庫規準中的主動拆解問題與提出可執行方案；可再確認成效衡量方式。";
  if (score >= 70) return "此選項具備基本處理方向；建議追問決策依據、利害關係人與替代方案。";
  return "此選項較需補充問題釐清、影響評估與具體行動，可由 HR 透過追問確認實際作法。";
}
