export type Course = {
  id: string;
  title: string;
  mode: "線上" | "線下";
  hours: number;
  partner: string;
  promise?: string;
  icon: string;
  description: string;
  chapters: string[];
  unlockExp: number;
};

export const COURSES: Course[] = [
  {
    id: "pm",
    title: "敏捷專案管理實戰",
    mode: "線上",
    hours: 24,
    partner: "鋒線科技",
    promise: "🏆 完訓保障面試",
    icon: "📋",
    description:
      "將賽場上的目標拆解、即時溝通與戰術調整，轉化為敏捷專案管理能力。透過 Scrum 與看板實作，建立可直接應用的工作節奏。",
    chapters: [
      "觀念轉譯：敏捷開發與賽場戰術的共鳴",
      "工具實戰：Scrum 框架與日常看板管理",
      "期末檢定：鋒線科技實戰情境測驗",
    ],
    unlockExp: 0,
  },
  {
    id: "sales",
    title: "B2B 業務開發攻略",
    mode: "線下",
    hours: 16,
    partner: "快攻物流",
    promise: "🏆 完訓保障面試",
    icon: "🤝",
    description:
      "學習企業客戶開發、需求探索與商務提案，將運動員建立信任與團隊協作的優勢帶進業務現場。",
    chapters: ["業務開發基本功", "客戶需求與提案實戰", "商務談判演練"],
    unlockExp: 500,
  },
  {
    id: "data",
    title: "Google 數據分析證照班",
    mode: "線上",
    hours: 40,
    partner: "平台補助",
    promise: "💰 全額補助考照",
    icon: "📈",
    description: "從資料整理、分析到視覺化，運用數據發現問題並提出可行策略。",
    chapters: ["資料思維", "分析工具入門", "數據故事與視覺化"],
    unlockExp: 700,
  },
  {
    id: "brand",
    title: "運動品牌行銷入門",
    mode: "線上",
    hours: 12,
    partner: "籃板行銷",
    icon: "📣",
    description: "認識品牌定位、社群內容與運動行銷企劃，實際規劃一場品牌活動。",
    chapters: ["品牌與受眾", "社群內容企劃", "活動成效回顧"],
    unlockExp: 1000,
  },
  {
    id: "coach",
    title: "企業教練與團隊引導",
    mode: "線下",
    hours: 20,
    partner: "平台自營",
    icon: "🧭",
    description: "把賽場領導和經驗傳承轉化成團隊教練、工作坊設計與引導技巧。",
    chapters: ["教練式提問", "團隊引導技巧", "回饋與成長對話"],
    unlockExp: 1200,
  },
  {
    id: "pmp",
    title: "PMP 國際證照衝刺",
    mode: "線下",
    hours: 36,
    partner: "平台補助",
    promise: "💰 全額補助考照",
    icon: "🎓",
    description: "系統化複習專案管理知識，透過模擬題與案例演練準備國際證照。",
    chapters: ["專案管理架構", "預測式與敏捷方法", "模擬考與解題策略"],
    unlockExp: 1500,
  },
];

export const COURSE_HOURS = Object.fromEntries(
  COURSES.map((course) => [course.id, course.hours]),
) as Record<string, number>;
