export const ATHLETES = [
  { id: "SH-012", sport: "籃球", position: "控球後衛", exp: 720 },
  { id: "SH-028", sport: "游泳", position: "自由式選手", exp: 540 },
  { id: "SH-041", sport: "棒球", position: "捕手", exp: 860 },
  { id: "SH-056", sport: "田徑", position: "短跑選手", exp: 630 },
];

// 企業端一律使用匿名代號，不顯示運動員本名與內部編號。
export const ANONYMOUS_IDS: Record<string, string> = {
  "SH-012": "Athlete #52",
  "SH-028": "Athlete #28",
  "SH-041": "Athlete #41",
  "SH-056": "Athlete #56",
};
