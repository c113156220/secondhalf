export type DemoAccount = {
  id: string;
  type: "athlete" | "enterprise";
  label: string;
  subtitle: string;
  companyName?: string;
  department?: string;
};

export const DEFAULT_DEMO_ACCOUNT_ID = "athlete-SH-012";

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: "athlete-SH-012",
    type: "athlete",
    label: "SH-012",
    subtitle: "籃球・控球後衛・23歲",
  },
  {
    id: "athlete-SH-028",
    type: "athlete",
    label: "SH-028",
    subtitle: "游泳・自由式選手・25歲",
  },
  {
    id: "athlete-SH-041",
    type: "athlete",
    label: "SH-041",
    subtitle: "田徑・短跑隊長・24歲",
  },
  {
    id: "athlete-SH-056",
    type: "athlete",
    label: "SH-056",
    subtitle: "棒球・捕手・26歲",
  },
  {
    id: "enterprise-xinghai",
    type: "enterprise",
    label: "星海科技股份有限公司",
    subtitle: "科技業 HR",
    companyName: "星海科技股份有限公司",
    department: "人力資源部",
  },
  {
    id: "enterprise-dongneng",
    type: "enterprise",
    label: "動能整合行銷有限公司",
    subtitle: "運動行銷業",
    companyName: "動能整合行銷有限公司",
    department: "人才招募與賽事行銷部",
  },
  {
    id: "enterprise-yongfeng",
    type: "enterprise",
    label: "永豐實業股份有限公司",
    subtitle: "傳產永續人資",
    companyName: "永豐實業股份有限公司",
    department: "永續人資部",
  },
];

export const ATHLETE_DEMO_ACCOUNT_IDS = DEMO_ACCOUNTS.filter(
  (account) => account.type === "athlete",
).map((account) => account.id);
export const ENTERPRISE_DEMO_ACCOUNT_IDS = DEMO_ACCOUNTS.filter(
  (account) => account.type === "enterprise",
).map((account) => account.id);

export function getDemoAccount(accountId: string) {
  return DEMO_ACCOUNTS.find((account) => account.id === accountId) ?? DEMO_ACCOUNTS[0]!;
}

export function getAthleteIdFromDemoAccount(accountId: string) {
  const account = getDemoAccount(accountId);
  return account.type === "athlete" ? account.id.replace("athlete-", "") : "SH-012";
}
