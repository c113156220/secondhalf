import type { BehaviorDimension, RoleFamilyId } from "@/lib/role-fit";

export type JobBenchmark = {
  roleId: string;
  title: string;
  source: string;
  weights: Record<BehaviorDimension, number>;
  skillTags: string[];
};

const benchmark = (
  roleId: string,
  title: string,
  values: [number, number, number, number],
  skillTags: string[],
): JobBenchmark => ({
  roleId,
  title,
  source: "模擬公開徵才 JD 萃取",
  weights: {
    動態協調應變: values[0],
    資訊敏感與向上對齊: values[1],
    流程規範與細緻度: values[2],
    自主推進與跨部門溝通: values[3],
  },
  skillTags,
});

export const JOB_BENCHMARKS: Record<RoleFamilyId, JobBenchmark[]> = {
  administration: [
    benchmark(
      "secretary",
      "秘書",
      [90, 90, 55, 80],
      ["行程協調", "會議管理", "資訊對齊", "機密管理"],
    ),
    benchmark(
      "admin-assistant",
      "行政助理",
      [55, 60, 90, 60],
      ["文件整理", "表單流程", "資料輸入", "細節校對"],
    ),
    benchmark(
      "office-manager",
      "總務",
      [75, 60, 85, 70],
      ["採購管理", "資產盤點", "廠商協調", "行政流程"],
    ),
    benchmark(
      "document-controller",
      "文件管理師",
      [30, 75, 95, 45],
      ["版本控管", "文件稽核", "檔案命名", "資料保密"],
    ),
    benchmark(
      "admin-officer",
      "行政人員",
      [55, 65, 85, 55],
      ["庶務支援", "公文處理", "會議支援", "系統操作"],
    ),
    benchmark(
      "admin-manager",
      "行政主管",
      [75, 80, 80, 90],
      ["制度規劃", "資源管理", "跨部門協作", "團隊管理"],
    ),
  ],
  "marketing-project": [
    benchmark(
      "project-coordinator",
      "專案協調",
      [90, 75, 65, 90],
      ["時程追蹤", "利害關係人溝通", "風險管理", "專案工具"],
    ),
    benchmark(
      "marketing-planner",
      "行銷企劃",
      [55, 60, 60, 90],
      ["受眾洞察", "內容企劃", "成效分析", "品牌溝通"],
    ),
    benchmark(
      "partnership-executive",
      "異業合作專員",
      [70, 80, 45, 95],
      ["商務談判", "合作提案", "關係經營", "資源整合"],
    ),
    benchmark(
      "campaign-operations",
      "活動執行",
      [85, 55, 85, 70],
      ["活動企劃", "廠商管理", "現場應變", "風險檢核"],
    ),
  ],
  "business-hr": [
    benchmark(
      "people-operations",
      "人資／人事專員",
      [55, 85, 85, 65],
      ["人事流程", "勞動法規", "員工資料", "薪酬保密"],
    ),
    benchmark(
      "recruiting-coordinator",
      "招募／人才發展專員",
      [75, 80, 65, 85],
      ["招募協調", "結構化面談", "人才評估", "雇主品牌"],
    ),
    benchmark(
      "business-operations",
      "經營管理／營運專員",
      [80, 80, 75, 85],
      ["營運指標", "管理報表", "流程改善", "跨部門推進"],
    ),
  ],
};

export function getJobBenchmark(familyId: RoleFamilyId, roleId: string) {
  return JOB_BENCHMARKS[familyId].find((item) => item.roleId === roleId);
}
