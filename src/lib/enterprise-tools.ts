import type { Scenario } from "@/lib/store";
import { SANDBOX_QUESTION_BANK } from "@/lib/sandbox-bank";

const QUESTIONS = [
  {
    title: "客訴升級與壓力管理",
    question:
      "重要 B2B 客戶因交付延遲提出客訴，並要求今天內提出補救方案。你會如何穩定客戶關係並協調內部團隊？",
    options: [
      "先確認客戶影響與時限，提出分階段補救方案並同步負責團隊。",
      "先承諾立即處理，之後再確認可行時程。",
      "將客訴轉交主管，等待指示後再回覆。",
    ],
  },
  {
    title: "需求探索與商務決策",
    question:
      "客戶表示目前方案無法解決營運問題，但需求描述仍不明確。你會如何釐清問題並提出下一步？",
    options: [
      "以問題訪談確認成功指標、限制與決策者，再提出可驗證的方案。",
      "立即提供折扣，希望先促成簽約。",
      "介紹所有產品功能，請客戶自行選擇。",
    ],
  },
  {
    title: "跨部門客訴協作",
    question: "客戶問題需要產品、物流與客服共同處理，但各部門有不同優先順序。你會怎麼推進？",
    options: [
      "整理共同目標、責任分工與回報時點，讓客戶獲得一致更新。",
      "分別要求各部門自行處理，避免介入跨部門決策。",
      "待所有部門完成後再一次回覆客戶。",
    ],
  },
] as const;

export function generateRequirementScenarios(need: string, role: string): Scenario[] {
  const summary = need.trim().replace(/\s+/g, " ").slice(0, 180);
  const bankRole =
    role === "B2B 業務"
      ? "商務開發與策略合作"
      : role.slice(0, role.indexOf(" (") > 0 ? role.indexOf(" (") : role.length);
  const roleQuestions = SANDBOX_QUESTION_BANK.filter((question) =>
    question.roleTag.startsWith(bankRole),
  ).slice(0, 2);
  const templates =
    role === "B2B 業務"
      ? QUESTIONS
      : roleQuestions.length === 2
        ? [
            ...roleQuestions.map((question) => ({
              title: question.title,
              question: question.question,
              options: question.options,
            })),
            {
              title: "突發狀況與行動優先級",
              question: `執行「${summary}」相關工作時，突然出現影響交付的突發狀況。你會如何確認影響、安排優先順序並同步相關夥伴？`,
              options: [
                "先界定影響與時限，提出可執行的備案並同步負責夥伴。",
                "先承諾立即完成，稍後再確認資源是否足夠。",
                "等待主管安排後再採取行動。",
              ],
            },
          ]
        : QUESTIONS;

  // 標題只用中文部門名，不帶括號內的英文名稱。
  const shortRole = role.replace(/\s*\(.*\)\s*$/, "");
  return templates.map((question) => ({
    id: crypto.randomUUID(),
    title: `${shortRole}｜${question.title}`,
    role,
    roleTag: role,
    question: `職缺需求：「${summary}」\n\n${question.question}`,
    options: [...question.options],
    assignedTo: "SH-012",
    isFollowUp: false,
  }));
}
