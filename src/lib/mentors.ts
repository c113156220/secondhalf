export type CoachAccountId = "coach-lin" | "coach-chen" | "coach-wang" | "coach-zhang";

export const MENTORS = [
  {
    id: 1,
    accountId: "coach-lin",
    accountName: "lin.zhihao",
    name: "林志豪",
    past: "前職籃得分後衛",
    now: "科技業產品經理",
    tags: ["產品規劃", "跨部門溝通"],
    ini: "林",
  },
  {
    id: 2,
    accountId: "coach-chen",
    accountName: "chen.yijun",
    name: "陳怡君",
    past: "前國家隊游泳選手",
    now: "外商業務總監",
    tags: ["B2B 銷售", "談判"],
    ini: "陳",
  },
  {
    id: 3,
    accountId: "coach-wang",
    accountName: "wang.jianmin",
    name: "王建民",
    past: "前職棒捕手",
    now: "物流營運經理",
    tags: ["營運管理", "團隊帶領"],
    ini: "王",
  },
  {
    id: 4,
    accountId: "coach-zhang",
    accountName: "zhang.yating",
    name: "張雅婷",
    past: "企業 HR 長",
    now: "人才發展顧問",
    tags: ["履歷健檢", "面試模擬"],
    ini: "張",
  },
] as const;
