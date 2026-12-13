export type AthleteStatus = "active" | "retired";
export type AgeGroup = "20-24" | "25-30" | "31-40" | "41-45";
export const STATUS_LABELS: Record<AthleteStatus, string> = { active: "現役", retired: "已退役" };
export const AGE_GROUP_LABELS: Record<AgeGroup, string> = {
  "20-24": "20–24 歲",
  "25-30": "25–30 歲",
  "31-40": "31–40 歲",
  "41-45": "41–45 歲",
};

// 示範資料：現役／退役與年齡區間僅供展示。
export const ATHLETES: { id: string; sport: string; position: string; exp: number; status: AthleteStatus; ageGroup: AgeGroup }[] = [
  { id: "SH-012", sport: "籃球", position: "控球後衛", exp: 720, status: "active", ageGroup: "20-24" },
  { id: "SH-028", sport: "游泳", position: "自由式選手", exp: 540, status: "retired", ageGroup: "25-30" },
  { id: "SH-041", sport: "棒球", position: "捕手", exp: 860, status: "active", ageGroup: "25-30" },
  { id: "SH-056", sport: "田徑", position: "短跑選手", exp: 630, status: "retired", ageGroup: "31-40" },
];

// 企業端一律使用匿名代號，不顯示運動員本名與內部編號。
export const ANONYMOUS_IDS: Record<string, string> = {
  "SH-012": "Athlete #52",
  "SH-028": "Athlete #28",
  "SH-041": "Athlete #41",
  "SH-056": "Athlete #56",
};
