import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Bot,
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useStore,
  type EnterpriseEvaluation,
  type PendingAnswer,
  type Scenario,
} from "@/lib/store";
import {
  SANDBOX_DEPARTMENTS,
  SANDBOX_QUESTION_BANK,
  suggestSandboxScore,
} from "@/lib/sandbox-bank";
import { generateRequirementScenarios } from "@/lib/enterprise-tools";
import { BEHAVIOR_DIMENSIONS, ROLE_FAMILIES, type RoleFamilyId } from "@/lib/role-fit";
import { getJobBenchmark } from "@/lib/job-benchmarks";
import { getAnonymousAthleteLabel } from "@/lib/anonymous-identity";

export const Route = createFileRoute("/enterprise/sandbox")({
  head: () => ({
    meta: [
      { title: "沙盒評量中心｜SecondHalf 企業端" },
      { name: "description", content: "建立盲測情境題並評量運動員作答。" },
    ],
  }),
  component: EvaluationCenter,
});
const ROLE_TAGS = [...SANDBOX_DEPARTMENTS];
const PIVOT_ROLES = [...SANDBOX_DEPARTMENTS];
const ROLE_FAMILY_IDS: RoleFamilyId[] = ["administration", "marketing-project", "business-hr"];
const ROLE_DEPARTMENTS: Record<string, string> = {
  secretary: SANDBOX_DEPARTMENTS[3],
  "admin-assistant": SANDBOX_DEPARTMENTS[3],
  "office-manager": SANDBOX_DEPARTMENTS[3],
  "document-controller": SANDBOX_DEPARTMENTS[3],
  "admin-officer": SANDBOX_DEPARTMENTS[3],
  "admin-manager": SANDBOX_DEPARTMENTS[3],
  "project-coordinator": SANDBOX_DEPARTMENTS[2],
  "marketing-planner": SANDBOX_DEPARTMENTS[0],
  "partnership-executive": SANDBOX_DEPARTMENTS[1],
  "campaign-operations": SANDBOX_DEPARTMENTS[2],
  "people-operations": SANDBOX_DEPARTMENTS[3],
  "recruiting-coordinator": SANDBOX_DEPARTMENTS[3],
  "business-operations": SANDBOX_DEPARTMENTS[2],
};
function EvaluationCenter() {
  const {
    scenarios,
    addScenario,
    updateScenario,
    deleteScenario,
    pendingAnswers,
    enterpriseEvaluations,
    decideEvaluation,
    decideTestEvaluation,
    addFollowUpQuestion,
    showToast,
    hydrated,
    jobRequirements,
    setJobRequirements,
    activeDemoAccount,
    activeAthleteId,
    pipeline,
  } = useStore();
  const [title, setTitle] = useState("");
  const [roleTag, setRoleTag] = useState(ROLE_TAGS[0] ?? "行銷");
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", "", ""]);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedScenarioId, setExpandedScenarioId] = useState<string | null>(null);
  const [jobNeed, setJobNeed] = useState("");
  const [jobRole, setJobRole] = useState("B2B 業務");
  const [generatedDraft, setGeneratedDraft] = useState<Scenario[]>([]);
  const [generatorError, setGeneratorError] = useState("");
  const selectJobRole = (familyId: RoleFamilyId, roleId: string) => {
    const benchmark = getJobBenchmark(familyId, roleId);
    if (!benchmark) return;
    setJobRequirements({
      ...jobRequirements,
      familyId,
      roleId,
      weights: benchmark.weights,
    });
  };
  const resetForm = () => {
    setTitle("");
    setRoleTag(ROLE_TAGS[0] ?? "行銷");
    setQuestion("");
    setOptions(["", "", ""]);
    setError("");
    setEditingId(null);
  };
  const createScenario = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const clean = options.map((option) => option.trim());
    if (!title.trim() || !question.trim() || clean.some((option) => !option)) {
      setError("請填妥專案名稱、情境題與所有選項。");
      return;
    }
    if (new Set(clean).size !== clean.length) {
      setError("作答選項不可重複。");
      return;
    }
    if (
      scenarios.filter(
        (scenario) =>
          scenario.roleTag === roleTag && scenario.id !== editingId && !scenario.isFollowUp,
      ).length >= 2
    ) {
      setError(`${roleTag}職位已達 2 題上限。`);
      return;
    }
    const scenario: Scenario = {
      id: editingId ?? crypto.randomUUID(),
      title: title.trim(),
      role: roleTag,
      roleTag,
      question: question.trim(),
      options: clean,
      assignedTo:
        activeDemoAccount.type === "athlete"
          ? (activeAthleteId ?? "SH-012")
          : (pipeline[0]?.athleteId ?? "SH-012"),
      isFollowUp: false,
    };
    if (editingId) {
      updateScenario(scenario);
      showToast("情境題已更新，運動員沙盒同步完成。");
    } else {
      addScenario(scenario);
      showToast("情境題已建立並同步至運動員盲測沙盒。");
    }
    resetForm();
  };
  const beginEdit = (scenario: Scenario) => {
    setEditingId(scenario.id);
    setTitle(scenario.title);
    setRoleTag(scenario.roleTag);
    setQuestion(scenario.question);
    setOptions([...scenario.options]);
    setError("");
    document
      .getElementById("scenario-form")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const groupedAnswers = Object.values(
    pendingAnswers.reduce<Record<string, PendingAnswer[]>>((groups, answer) => {
      const key = answer.testId || answer.id;
      (groups[key] ??= []).push(answer);
      return groups;
    }, {}),
  )
    .map((items) => items.sort((a, b) => a.submittedAt.localeCompare(b.submittedAt)))
    .sort((a, b) => (b[0]?.submittedAt ?? "").localeCompare(a[0]?.submittedAt ?? ""));
  const answers = groupedAnswers.flat();
  const generateDraft = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (jobNeed.trim().length < 12) {
      setGeneratorError("請提供至少 12 個字的職缺需求，讓情境題能對應工作內容。");
      return;
    }
    const targetRole = ROLE_FAMILIES[jobRequirements.familyId].roles.find(
      (role) => role.id === jobRequirements.roleId,
    );
    const targetDepartment = ROLE_DEPARTMENTS[jobRequirements.roleId] ?? jobRole;
    const priorityDimensions = BEHAVIOR_DIMENSIONS.filter(
      (dimension) => jobRequirements.weights[dimension] >= 60,
    ).join("、");
    const pressureNotes =
      [
        jobRequirements.pressure.scheduleChanges && "臨時排程衝突",
        jobRequirements.pressure.confidentiality && "敏感資訊需保密並向上對齊",
        jobRequirements.pressure.limitedResources && "人力或資源有限，需取捨優先順序",
      ]
        .filter(Boolean)
        .join("、") || "一般工作節奏";
    setGeneratedDraft(
      generateRequirementScenarios(jobNeed, targetDepartment).map((scenario) => ({
        ...scenario,
        title: `${targetRole?.name ?? jobRole}｜${scenario.title}`,
        role: targetDepartment,
        roleTag: targetDepartment,
        question: `職務需求：${targetRole?.name ?? jobRole}；優先觀察：${priorityDimensions || "綜合職能"}。情境壓力：${pressureNotes}。\n\n${scenario.question}`,
      })),
    );
    setGeneratorError("");
  };
  const publishDraft = () => {
    for (const scenario of generatedDraft) addScenario(scenario);
    showToast("3 題職缺情境盲測已發布至示範沙盒。");
    setGeneratedDraft([]);
  };
  return (
    <div className="space-y-8" id="evaluations">
      <div>
        <p className="mb-2 text-xs font-bold text-sports-orange">EVALUATION CENTER</p>
        <h1 className="page-title text-4xl font-bold">沙盒評量與派發中心</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          職位標籤只供企業端評量與媒合使用，運動員作答時不會看見。
        </p>
      </div>
      <section className="panel p-6">
        <p className="text-xs font-bold tracking-widest text-primary">職能需求設定 · MVP 示範</p>
        <h2 className="mt-1 text-2xl font-bold">先定義職務，再產生情境</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          需求權重會進入運動員適配計算；選項與耗時只用於可解釋示範，不作為自動錄取決策。
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-[minmax(12rem,0.8fr)_2fr]">
          <fieldset>
            <legend className="mb-2 text-sm font-bold">目標職類</legend>
            <div className="space-y-2">
              {ROLE_FAMILY_IDS.map((familyId) => (
                <button
                  key={familyId}
                  type="button"
                  aria-pressed={jobRequirements.familyId === familyId}
                  onClick={() => selectJobRole(familyId, ROLE_FAMILIES[familyId].roles[0]!.id)}
                  className={`w-full whitespace-nowrap overflow-hidden text-ellipsis rounded-md border p-3 text-left text-sm font-semibold ${jobRequirements.familyId === familyId ? "border-primary bg-primary/5 text-primary" : "hover:border-primary/50"}`}
                >
                  {ROLE_FAMILIES[familyId].name}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-bold">細分職務（單選，最多選 1 個）</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {ROLE_FAMILIES[jobRequirements.familyId].roles.map((role) => {
                const benchmark = getJobBenchmark(jobRequirements.familyId, role.id);
                return (
                  <label
                    key={role.id}
                    className={`min-w-0 cursor-pointer overflow-hidden rounded-md border p-3 text-sm ${jobRequirements.roleId === role.id ? "border-primary bg-primary/5" : "hover:border-primary/50"}`}
                  >
                    <span className="flex min-w-0 items-center gap-2 whitespace-nowrap font-semibold">
                      <input
                        type="radio"
                        name="target-job-role"
                        checked={jobRequirements.roleId === role.id}
                        onChange={() => selectJobRole(jobRequirements.familyId, role.id)}
                      />
                      {role.name}
                    </span>
                    <span className="mt-2 block whitespace-nowrap overflow-hidden text-ellipsis text-xs text-muted-foreground">
                      JD 技能標籤：{benchmark?.skillTags.join("、")}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          能力基準來源：{getJobBenchmark(jobRequirements.familyId, jobRequirements.roleId)?.source}
          。 選定職務會自動帶入權重建議，仍可自行微調。
        </p>
        <fieldset className="mt-5 grid gap-3 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-bold">看重的底層能力（0–100）</legend>
          {BEHAVIOR_DIMENSIONS.map((dimension) => (
            <label key={dimension} className="rounded-md border p-3 text-xs font-semibold">
              <span className="flex justify-between gap-2">
                <span className="whitespace-nowrap">{dimension}</span>
                <b className="text-primary">{jobRequirements.weights[dimension]}</b>
              </span>
              <input
                aria-label={`${dimension}權重`}
                className="mt-2 p-0"
                type="range"
                min={0}
                max={100}
                step={5}
                value={jobRequirements.weights[dimension]}
                onChange={(event) =>
                  setJobRequirements({
                    ...jobRequirements,
                    weights: {
                      ...jobRequirements.weights,
                      [dimension]: Number(event.target.value),
                    },
                  })
                }
              />
            </label>
          ))}
        </fieldset>
        <fieldset className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
          <legend className="mb-2 w-full text-sm font-bold">情境壓力變數</legend>
          {(
            [
              ["scheduleChanges", "突發衝突／排程變動"],
              ["confidentiality", "資訊保密／向上對齊"],
              ["limitedResources", "時間壓力／資源取捨"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex min-w-max items-center whitespace-nowrap gap-2 text-sm">
              <input
                type="checkbox"
                checked={jobRequirements.pressure[key]}
                onChange={(event) =>
                  setJobRequirements({
                    ...jobRequirements,
                    pressure: { ...jobRequirements.pressure, [key]: event.target.checked },
                  })
                }
              />
              <span className="whitespace-nowrap">{label}</span>
            </label>
          ))}
        </fieldset>
      </section>
      <section className="panel p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">職缺情境副本生成器</h2>
            <p className="text-xs text-muted-foreground">
              依職缺描述產生 3 題規則式示範題，非外部 AI 生成。
            </p>
          </div>
        </div>
        <form className="space-y-4" onSubmit={generateDraft}>
          <label className="block text-sm font-semibold">
            職缺需求
            <textarea
              required
              minLength={12}
              maxLength={500}
              rows={3}
              className="mt-2 resize-y"
              value={jobNeed}
              onChange={(event) => setJobNeed(event.target.value)}
              placeholder="例如：我們缺一個抗壓性高、要能應付客訴的 B2B 業務"
            />
          </label>
          <label className="block max-w-sm text-sm font-semibold">
            補充題庫方向
            <select
              className="mt-2"
              value={jobRole}
              onChange={(event) => setJobRole(event.target.value)}
            >
              {ROLE_TAGS.map((role) => (
                <option key={role}>{role}</option>
              ))}
              <option>B2B 業務</option>
            </select>
          </label>
          {generatorError && (
            <p role="alert" className="text-sm text-destructive">
              {generatorError}
            </p>
          )}
          <Button type="submit">
            <Sparkles className="h-4 w-4" />
            產生 3 題草稿
          </Button>
        </form>
        {generatedDraft.length > 0 && (
          <div className="mt-5 space-y-4 border-t pt-5">
            <h3 className="font-bold">題目預覽</h3>
            <div className="grid gap-3 md:grid-cols-3">
              {generatedDraft.map((scenario) => (
                <article key={scenario.id} className="rounded-lg bg-secondary p-4">
                  <h4 className="font-bold">{shortScenarioTitle(scenario.title)}</h4>
                  <p className="mt-2 text-sm leading-6">{scenarioDescription(scenario.question)}</p>
                </article>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setGeneratedDraft([])}>
                  捨棄草稿
                </Button>
                <Button onClick={publishDraft}>確認並發布 3 題</Button>
              </div>
            </div>
          </div>
        )}
      </section>
      <section className="panel p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <FlaskConical className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">企業情境出題器</h2>
            <p className="text-xs text-muted-foreground">
              每個職位最多建立 2 題，建議每職位 1–2 題。
            </p>
          </div>
        </div>
        <form id="scenario-form" className="space-y-5 scroll-mt-24" onSubmit={createScenario}>
          <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
            <label className="text-sm font-semibold">
              情境名稱
              <input
                required
                maxLength={80}
                className="mt-2"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="例如：運動品牌新品上市"
              />
            </label>
            <label className="text-sm font-semibold">
              職位標籤（僅企業可見）
              <select
                className="mt-2"
                value={roleTag}
                onChange={(event) => {
                  setRoleTag(event.target.value);
                  setError("");
                }}
              >
                {ROLE_TAGS.map((role) => (
                  <option key={role} value={role}>
                    {role}（{scenarios.filter((scenario) => scenario.roleTag === role).length}/2
                    題）
                  </option>
                ))}
              </select>
              <span className="mt-1 block text-xs text-muted-foreground">此標籤對運動員隱藏。</span>
            </label>
          </div>
          <label className="block text-sm font-semibold">
            專案情境題
            <textarea
              required
              maxLength={1000}
              rows={4}
              className="mt-2 resize-y"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="描述真實工作情境與希望觀察的決策方式…"
            />
          </label>
          <fieldset>
            <legend className="mb-3 text-sm font-semibold">預設作答選項</legend>
            <div className="space-y-3">
              {options.map((option, index) => (
                <label key={index} className="flex items-center gap-3">
                  <span className="font-display text-lg font-bold text-primary">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <input
                    required
                    maxLength={200}
                    aria-label={`選項 ${String.fromCharCode(65 + index)}`}
                    value={option}
                    onChange={(event) =>
                      setOptions(
                        options.map((current, i) => (i === index ? event.target.value : current)),
                      )
                    }
                    placeholder={`填寫選項 ${String.fromCharCode(65 + index)}`}
                  />
                </label>
              ))}
            </div>
          </fieldset>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 border-t pt-4">
            {editingId && (
              <Button type="button" variant="outline" onClick={resetForm}>
                取消編輯
              </Button>
            )}
            <Button disabled={!hydrated} type="submit">
              {editingId ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  儲存修改
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  建立盲測情境
                </>
              )}
            </Button>
          </div>
        </form>
        <div className="mt-6 border-t pt-5">
          <h3 className="mb-3 font-bold">內建綜合題庫（{SANDBOX_QUESTION_BANK.length} 題）</h3>
          <p className="mb-3 text-xs text-muted-foreground">
            每次測驗從以下五個部門各隨機抽取一題；職位標籤只在企業閱卷中心顯示。
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {SANDBOX_QUESTION_BANK.map((scenario) => (
              <div key={scenario.id} className="rounded-md border bg-background p-3">
                <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <p className="min-w-0 flex-1 text-sm font-semibold">{scenario.title}</p>
                  <span className="max-w-full whitespace-normal break-words rounded bg-primary/10 px-2 py-1 text-[10px] font-bold text-primary sm:max-w-[65%] sm:text-right">
                    {scenario.roleTag}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                  {scenario.question}
                </p>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-6 border-t pt-5">
          <h3 className="mb-3 font-bold">企業自訂／已派發題目（{scenarios.length}）</h3>
          {scenarios.length === 0 ? (
            <p className="text-sm text-muted-foreground">尚無企業自訂題目。</p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {scenarios.map((scenario) => (
                <article key={scenario.id} className="rounded-lg bg-secondary p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold">{scenario.title}</p>
                      <span className="mt-1 inline-flex rounded-full bg-primary/10 px-2 py-1 text-xs font-bold text-primary">
                        企業標籤：{scenario.roleTag}
                      </span>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label={`查看${scenario.title}`}
                        onClick={() =>
                          setExpandedScenarioId(
                            expandedScenarioId === scenario.id ? null : scenario.id,
                          )
                        }
                      >
                        {expandedScenarioId === scenario.id ? "收合" : "查看"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label={`編輯${scenario.title}`}
                        onClick={() => beginEdit(scenario)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        編輯
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label={`刪除${scenario.title}`}
                        onClick={() => {
                          if (
                            window.confirm(
                              `確定刪除「${scenario.title}」？已提交的作答和評分紀錄會保留。`,
                            )
                          ) {
                            deleteScenario(scenario.id);
                            if (editingId === scenario.id) resetForm();
                            if (expandedScenarioId === scenario.id) setExpandedScenarioId(null);
                            showToast("情境題已刪除；既有作答與評量紀錄保留。");
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        刪除
                      </Button>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{scenario.question}</p>
                  {expandedScenarioId === scenario.id && (
                    <div className="mt-3 rounded-md border bg-background p-3">
                      <p className="text-xs font-bold">預設選項</p>
                      <ol className="mt-2 list-inside list-[upper-alpha] space-y-1 text-sm">
                        {scenario.options.map((option) => (
                          <li key={option}>{option}</li>
                        ))}
                      </ol>
                      <p className="mt-2 text-xs text-muted-foreground">
                        另提供「其他」自填 · {scenario.isFollowUp ? "追加情境題" : "標準情境題"}
                      </p>
                    </div>
                  )}
                  <p className="mt-2 text-xs text-muted-foreground">
                    {scenario.options.length} 個預設選項 · 運動員可選「其他」自填
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-widest text-primary">HUMAN REVIEW</p>
            <h2 className="flex items-center gap-2 text-2xl font-bold">
              <ClipboardList className="h-6 w-6" />
              運動員作答閱卷
            </h2>
          </div>
          <span className="rounded-full bg-secondary px-3 py-1 text-sm">
            待評答案{" "}
            {
              answers.filter(
                (answer) =>
                  !enterpriseEvaluations.some(
                    (evaluation) => evaluation.pendingAnswerId === answer.id,
                  ),
              ).length
            }
          </span>
        </div>
        {groupedAnswers.length === 0 ? (
          <div className="panel p-8 text-center text-sm text-muted-foreground">
            目前尚無送交評估的答案。運動員送出沙盒作答後會自動出現在此處。
          </div>
        ) : (
          groupedAnswers.map((testAnswers) => (
            <TestReview
              key={testAnswers[0]?.testId || testAnswers[0]?.id}
              answers={testAnswers}
              evaluations={enterpriseEvaluations}
              onDecide={(testId, items, score, comment, decision, pivotRole) => {
                if (testId) decideTestEvaluation(testId, score, comment, decision, pivotRole);
                else if (items[0]) decideEvaluation(items[0], score, comment, decision, pivotRole);
              }}
              onFollowUp={addFollowUpQuestion}
              showToast={showToast}
            />
          ))
        )}
      </section>
    </div>
  );
}

function TestReview({
  answers,
  evaluations,
  onDecide,
  onFollowUp,
  showToast,
}: {
  answers: PendingAnswer[];
  evaluations: EnterpriseEvaluation[];
  onDecide: (
    testId: string,
    answers: PendingAnswer[],
    score: number,
    comment: string,
    decision: EnterpriseEvaluation["decision"],
    pivotRole?: string,
  ) => void;
  onFollowUp: (scenario: Scenario) => void;
  showToast: (message: string) => void;
}) {
  const [score, setScore] = useState("");
  const [comment, setComment] = useState("");
  const [pivotRole, setPivotRole] = useState(PIVOT_ROLES[0] ?? "");
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [followUpQuestion, setFollowUpQuestion] = useState("");
  const first = answers[0];
  if (!first) return null;
  const testId = first.testId;
  const evaluation = answers
    .map((answer) => evaluations.find((item) => item.pendingAnswerId === answer.id))
    .find(Boolean);
  const date = new Date(first.submittedAt).toLocaleString("zh-TW");
  const suggestion = suggestSandboxScore(answers);
  const applySuggestion = () => {
    if (!suggestion) return;
    setScore(String(suggestion.score));
    setComment(suggestion.comment);
  };
  const decision = (value: EnterpriseEvaluation["decision"]) => {
    const numericScore = Number(score || evaluation?.score);
    const finalComment = comment || evaluation?.comment || "";
    if (
      !Number.isInteger(numericScore) ||
      numericScore < 1 ||
      numericScore > 100 ||
      !finalComment.trim()
    )
      return;
    onDecide(testId, answers, numericScore, finalComment.trim(), value, pivotRole);
    showToast(
      value === "interview"
        ? "面試通知已發送，綜合評估結果已同步。"
        : value === "pivot"
          ? "正向轉向建議已發送。"
          : "綜合測驗已追加進階題並通知運動員。",
    );
  };
  const makeFollowUp = () => {
    const trimmed = followUpQuestion.trim();
    if (!trimmed) return;
    onFollowUp({
      id: crypto.randomUUID(),
      title: "綜合測驗｜進階追問",
      role: pivotRole,
      roleTag: pivotRole,
      question: trimmed,
      options: [
        "先分析關鍵資訊，再提出可執行方案",
        "先採取行動並同步相關夥伴",
        "其他，補充具體作法",
      ],
      assignedTo: first.athleteId,
      isFollowUp: true,
    });
    decision("followup");
    setFollowUpQuestion("");
    setFollowUpOpen(false);
  };
  return (
    <article className="panel overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-secondary/50 p-5">
        <div>
          <p className="text-xs font-bold text-primary">
            {getAnonymousAthleteLabel(first.athleteId)} ·{" "}
            {first.athleteId} · 綜合盲測
          </p>
          <h3 className="mt-1 text-xl font-bold">五部門情境測驗卷</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {answers.length} 題 · {date} {testId && <span>· 測驗編號 {testId.slice(0, 8)}</span>}
          </p>
        </div>
        {evaluation && (
          <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-primary">
            已評分 {evaluation.score} 分
          </span>
        )}
      </header>
      <div className="grid lg:grid-cols-2">
        <section className="space-y-3 border-b p-4 md:p-5 lg:border-b-0 lg:border-r">
          <h4 className="flex items-center gap-2 font-bold">
            <ClipboardList className="h-4 w-4 text-primary" />
            原始作答紀錄
          </h4>
          {answers.map((answer, index) => (
            <article key={answer.id} className="rounded-lg border bg-background p-4">
              <div className="flex flex-col items-start gap-2 sm:flex-row sm:justify-between">
                <span className="rounded-full bg-primary/10 px-2 py-1 text-[10px] font-bold text-primary">
                  情境 {index + 1}
                </span>
                <span className="min-w-0 max-w-full break-words text-left text-[10px] font-semibold text-muted-foreground sm:max-w-[65%] sm:text-right">
                  {answer.roleTag}
                </span>
              </div>
              <h5 className="mt-3 text-sm font-bold leading-6">{answer.question}</h5>
              <div className="mt-3 rounded-md bg-secondary p-3 text-sm">
                <p className="font-semibold">
                  {answer.selectedOption === null
                    ? "✍️ 選擇其他 · 自填作答"
                    : `選擇 ${String.fromCharCode(65 + (answer.selectedOption ?? 0))}`}
                </p>
                <p className="mt-1 whitespace-pre-wrap leading-6">{answer.answerText}</p>
              </div>
            </article>
          ))}
        </section>
        <section className="space-y-4 p-4 md:p-5">
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
            <h4 className="flex items-center gap-2 font-bold">
              <Bot className="h-4 w-4 text-primary" />
              AI 輔助評分建議{" "}
              <span className="rounded bg-primary/10 px-2 py-0.5 text-[10px] text-primary">
                DEMO
              </span>
            </h4>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              以內建情境題預設選項規準（90／70／50）取平均，模擬 AI 輔助評分建議；未連接外部
              AI。建議僅供參考，請 HR 核對原始作答後決定最終評分。
            </p>
            {suggestion ? (
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="font-bold">
                    建議綜合分數 <span className="text-2xl text-primary">{suggestion.score}</span>
                    <span className="text-sm text-muted-foreground"> / 100</span>
                  </p>
                  <span className="text-xs text-muted-foreground">
                    依 {suggestion.scoredCount} 題有評分規準的選擇題計算
                  </span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border bg-background p-3 text-sm">
                    <p className="font-semibold">作答亮點｜{suggestion.strongestAnswer.title}</p>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {suggestion.strongestFeedback}
                    </p>
                  </div>
                  {suggestion.followUpAnswer.id !== suggestion.strongestAnswer.id && (
                    <div className="rounded-lg border bg-background p-3 text-sm">
                      <p className="font-semibold">建議追問｜{suggestion.followUpAnswer.title}</p>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        {suggestion.followUpFeedback}
                      </p>
                    </div>
                  )}
                </div>
                {suggestion.unscoredCount > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {suggestion.unscoredCount} 題為自填或非內建題目，未納入分數，請由 HR 人工審閱。
                  </p>
                )}
                <Button type="button" variant="outline" onClick={applySuggestion}>
                  套用建議至 HR 決策
                </Button>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                此測驗沒有可對照的內建選項規準，不提供分數建議；請 HR 依原始作答人工評閱。
              </p>
            )}
          </div>
          <div className="rounded-xl border-2 border-primary/20 p-4">
            <h5 className="font-bold">HR 最終決策</h5>
            <div className="mt-3 grid gap-3 sm:grid-cols-[130px_1fr]">
              <label className="text-xs font-semibold">
                綜合評分（1–100）
                <input
                  type="number"
                  min={1}
                  max={100}
                  step={1}
                  value={score || evaluation?.score.toString() || ""}
                  onChange={(event) => setScore(event.target.value)}
                  className="mt-2"
                  placeholder="例如 86"
                />
              </label>
              <label className="text-xs font-semibold">
                企業評語
                <textarea
                  rows={3}
                  maxLength={800}
                  value={comment || evaluation?.comment || ""}
                  onChange={(event) => setComment(event.target.value)}
                  className="mt-2 resize-y"
                  placeholder="綜合評語及面試／轉向建議…"
                />
              </label>
            </div>
            <label className="mt-3 block text-xs font-semibold">
              適配部門
              <select
                className="mt-2"
                value={pivotRole}
                onChange={(event) => setPivotRole(event.target.value)}
              >
                {PIVOT_ROLES.map((role) => (
                  <option key={role}>{role}</option>
                ))}
              </select>
            </label>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                disabled={
                  !valid(
                    score || evaluation?.score.toString() || "",
                    comment || evaluation?.comment || "",
                  )
                }
                onClick={() => decision("interview")}
              >
                <Sparkles className="h-4 w-4" />
                🎉 發送面試通知
              </Button>
              <Button
                variant="outline"
                disabled={
                  !valid(
                    score || evaluation?.score.toString() || "",
                    comment || evaluation?.comment || "",
                  )
                }
                onClick={() => decision("pivot")}
              >
                💡 建議轉向
              </Button>
              <Button
                variant="outline"
                disabled={
                  !valid(
                    score || evaluation?.score.toString() || "",
                    comment || evaluation?.comment || "",
                  )
                }
                onClick={() => setFollowUpOpen(!followUpOpen)}
              >
                <Plus className="h-4 w-4" />
                📝 追加情境題
              </Button>
            </div>
            {followUpOpen && (
              <div className="mt-3 rounded-lg bg-secondary p-3">
                <label className="block text-xs font-semibold">
                  追加一題進階情境
                  <textarea
                    rows={3}
                    maxLength={1000}
                    value={followUpQuestion}
                    onChange={(event) => setFollowUpQuestion(event.target.value)}
                    className="mt-2 resize-y"
                    placeholder="針對這份測驗需要再釐清的情境…"
                  />
                </label>
                <Button
                  className="mt-2"
                  size="sm"
                  disabled={
                    !followUpQuestion.trim() ||
                    !valid(
                      score || evaluation?.score.toString() || "",
                      comment || evaluation?.comment || "",
                    )
                  }
                  onClick={makeFollowUp}
                >
                  <Send className="h-4 w-4" />
                  派發並完成初評
                </Button>
              </div>
            )}
          </div>
          {evaluation && (
            <p className="text-xs text-muted-foreground">
              已儲存決策：
              {evaluation.decision === "interview"
                ? "面試邀請"
                : evaluation.decision === "pivot"
                  ? `建議轉向 ${evaluation.pivotRole ?? ""}`
                  : "追加情境題"}{" "}
              · 評分及評語已同步保留
            </p>
          )}
        </section>
      </div>
    </article>
  );
}
function valid(score: string, comment: string) {
  const numeric = Number(score);
  return Number.isInteger(numeric) && numeric >= 1 && numeric <= 100 && Boolean(comment.trim());
}

function shortScenarioTitle(title: string) {
  return title.replace(/（[^）]*）/g, "").replace(/\([^)]*\)/g, "");
}

function scenarioDescription(question: string) {
  const sections = question
    .split("\n\n")
    .map((section) => section.trim())
    .filter(Boolean);
  return sections[sections.length - 1] || question;
}
