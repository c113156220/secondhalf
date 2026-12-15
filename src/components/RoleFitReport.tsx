import { ArrowRight, CheckCircle2, GraduationCap, ShieldCheck } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { COURSES } from "@/lib/courses";
import {
  BEHAVIOR_DIMENSIONS,
  calculateRoleFit,
  type BehaviorDimension,
  type JobRequirements,
  type RoleFitResult,
} from "@/lib/role-fit";
import type { PendingAnswer } from "@/lib/store";

export function RoleFitReport({
  answers,
  requirements,
  completedCourseIds,
  compact = false,
  sampleAthleteId,
  resultOverride,
}: {
  answers: PendingAnswer[];
  requirements: JobRequirements;
  completedCourseIds: string[];
  compact?: boolean;
  sampleAthleteId?: string | undefined;
  resultOverride?: RoleFitResult | undefined;
}) {
  const result =
    resultOverride ?? calculateRoleFit(answers, requirements, completedCourseIds, sampleAthleteId);
  const primary = result.roles[0];
  const lower = result.roles.at(-1);
  const strongestDimension = Object.entries(result.behavior).sort((a, b) => b[1] - a[1])[0];
  const primaryDimension = primary
    ? [...BEHAVIOR_DIMENSIONS].sort(
        (a, b) =>
          result.behavior[b] * primary.weights[b] * requirements.weights[b] -
          result.behavior[a] * primary.weights[a] * requirements.weights[a],
      )[0]
    : undefined;
  const lowerGapDimension = lower ? lowestDimensionFor(lower.name, result) : null;
  const recommendedCourses = (primary?.courses ?? [])
    .map((id) => COURSES.find((course) => course.id === id))
    .filter((course) => course !== undefined);
  const completedGaps = recommendedCourses.filter((course) =>
    completedCourseIds.includes(course.id),
  );

  if (!primary || !lower || !strongestDimension) return null;
  const primaryDimensionKey = primaryDimension ?? BEHAVIOR_DIMENSIONS[0];

  if (!result.isSample && !result.analysisEligible) {
    const percentage = Math.round(result.validAnswerRatio * 100);
    return (
      <section
        className="rounded-md border border-amber-500/40 bg-amber-500/5 p-5"
        aria-live="polite"
      >
        <p className="font-bold text-foreground">作答資料不足</p>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          作答資料不足，請完整填答情境內容後再進行分析。（有效作答 {result.validAnswerCount}/
          {result.answerCount} 題，{percentage}%）
        </p>
      </section>
    );
  }

  if (compact) {
    return (
      <section
        className="w-full min-w-0 rounded-md border bg-background p-3"
        aria-label="細分職務適配分析"
      >
        <header className="min-w-0">
          <p className="text-[11px] font-bold text-primary">職能適配分析</p>
          <h3 className="mt-1 whitespace-nowrap text-base font-bold">
            主匹配｜{result.familyName}
          </h3>
          <p className="mt-1 whitespace-nowrap text-[11px] text-muted-foreground">
            {result.isSample ? "MVP 示範" : `${result.answerCount} 題作答`} · 平均決策{" "}
            {result.averageDecisionSeconds ?? "未記錄"}
            {result.averageDecisionSeconds !== null ? " 秒" : ""}
          </p>
        </header>

        <div className="mt-3 border-t pt-3">
          <p className="mb-2 text-[11px] font-bold">細分職務比例</p>
          <div className="grid grid-cols-4 gap-1 text-center">
            {result.roles.map((role) => (
              <div key={role.id} className="min-w-0 rounded-sm bg-secondary/60 px-1 py-2">
                <p className="whitespace-nowrap text-[11px] font-semibold leading-4">{role.name}</p>
                <p className="mt-1 text-sm font-bold text-primary">{role.percentage}%</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-3 border-t pt-3">
          <p className="mb-2 text-[11px] font-bold">行為指標</p>
          <div className="grid grid-cols-4 gap-1 text-center">
            {Object.entries(result.behavior).map(([dimension, value]) => (
              <div key={dimension} className="min-w-0">
                <p className="whitespace-nowrap text-[10px] leading-4 text-muted-foreground">
                  {SHORT_COMPACT_DIMENSIONS[dimension] ?? SHORT_DIMENSIONS[dimension] ?? dimension}
                </p>
                <p className="mt-1 text-xs font-bold">{Math.round(value * 100)}%</p>
                <div className="mx-auto mt-1 h-1 w-full max-w-12 overflow-hidden rounded-sm bg-muted">
                  <div
                    className="h-full bg-primary"
                    style={{ width: `${Math.round(value * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-3 grid grid-cols-[1fr_1fr] gap-2 border-t pt-3 text-[11px] leading-5">
          <p>
            <b>最高匹配：</b>
            {primary.name} {primary.percentage}%
          </p>
          <p>
            <b>相對較低：</b>
            {lower.name} {lower.percentage}%
          </p>
        </div>
        <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
          <b className="text-foreground">職能缺口：</b>
          {primary.gaps.join("、")} · 準備度 {primary.preparation}%
        </p>
      </section>
    );
  }

  return (
    <section className="panel space-y-5 p-5 md:p-6" aria-label="細分職務適配分析">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-widest text-primary">職能適配分析</p>
          <h2 className="mt-1 text-2xl font-bold">主匹配職類｜{result.familyName}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            20–30 歲退役運動員 ·{" "}
            {result.isSample ? "MVP 示範資料" : `${result.answerCount} 題作答結果`}
            {result.averageDecisionSeconds !== null &&
              ` · 平均決策 ${result.averageDecisionSeconds} 秒`}
          </p>
        </div>
        <span className="rounded-md border bg-secondary px-3 py-1.5 text-xs font-semibold">
          {requirements.roleId ? "企業需求已納入" : "預設權重"}
        </span>
      </header>

      <div className="grid min-w-0 gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="min-w-0">
          <h3 className="mb-3 text-sm font-bold">細分職務比例</h3>
          <div className="space-y-3">
            {result.roles.map((role, index) => (
              <div key={role.id}>
                <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold">
                    {role.name}
                    {index === 0 && <span className="ml-2 text-xs text-primary">主匹配</span>}
                  </span>
                  <span className="font-display font-bold">{role.percentage}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-sm bg-muted">
                  <div
                    className={`h-full transition-all ${index === 0 ? "bg-primary" : "bg-sports-orange/70"}`}
                    style={{ width: `${role.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            計算：作答策略 × 作答節奏 × 企業需求 × 職務權重，合計 100%。
          </p>
        </div>

        <div className="min-w-0 rounded-md bg-secondary/70 p-4">
          <h3 className="text-sm font-bold">行為指標</h3>
          <div className="mt-3 grid gap-x-4 gap-y-3 sm:grid-cols-2 xl:grid-cols-2">
            {Object.entries(result.behavior).map(([dimension, value]) => (
              <div key={dimension} className="min-w-0">
                <div className="mb-1 flex items-start justify-between gap-2 text-xs">
                  <span className="min-w-0 leading-5">
                    {SHORT_DIMENSIONS[dimension] ?? dimension}
                  </span>
                  <b className="shrink-0">{Math.round(value * 100)}%</b>
                </div>
                <div className="h-1.5 overflow-hidden rounded-sm bg-background">
                  <div
                    className="h-full bg-primary"
                    style={{ width: `${Math.round(value * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            協作傾向：{result.communicationTendency}
          </p>
        </div>
      </div>

      {compact && (
        <p className="border-t pt-3 text-xs leading-5 text-muted-foreground">
          <b className="text-foreground">職能缺口：</b>
          {primary.gaps.join("、")} · 準備度 {primary.preparation}%
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <article className="border-l-2 border-primary pl-4">
          <h3 className="font-bold">
            為何匹配：{primary.name} {primary.percentage}%
          </h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {result.isSample
              ? `此示範運動員在「${primaryDimensionKey}」的指標為 ${Math.round(result.behavior[primaryDimensionKey] * 100)}%，與該職務權重相符。`
              : `${primaryDimensionKey}是本次最高匹配職務的主要對應維度（個人指標 ${Math.round(result.behavior[primaryDimensionKey] * 100)}%，職務權重 ${Math.round(primary.weights[primaryDimensionKey] * 100)}%）。${answers[0]?.answerText ? `作答證據：「${answers[0].answerText}」` : "未提供作答證據。"}`}
          </p>
          {!result.isSample && answers[0] && (
            <p className="mt-2 text-xs text-muted-foreground">
              決策：
              {answers[0].selectedOption === null
                ? "自填作答"
                : `選項 ${String.fromCharCode(65 + answers[0].selectedOption)}`}
              「{answers[0].answerText}」 · 耗時：
              {answers[0].decisionSeconds ?? "未記錄"} 秒
            </p>
          )}
          {!compact && (
            <p className="mt-2 text-xs text-muted-foreground">
              行為本質是協調時序與利害關係人，不直接取決於運動項目或隊長經歷。
            </p>
          )}
        </article>
        <article className="border-l-2 border-muted-foreground/40 pl-4">
          <h3 className="font-bold">
            相對較低：{lower.name} {lower.percentage}%
          </h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            此職務較重視「{BEHAVIOR_FOR_ROLE(lower.name)}」。
            {lowerGapDimension ? (
              <>
                本次「{lowerGapDimension}」指標為{" "}
                {Math.round(result.behavior[lowerGapDimension] * 100)}%，該職務要求{" "}
                {Math.round(lower.weights[lowerGapDimension] * 100)}%，落差為{" "}
                {Math.max(
                  0,
                  Math.round(
                    (lower.weights[lowerGapDimension] - result.behavior[lowerGapDimension]) * 100,
                  ),
                )}
                個百分點。
              </>
            ) : (
              "目前作答證據與該職務需求的相對差距較大。"
            )}
          </p>
        </article>
      </div>

      {!compact && (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <article className="rounded-md border p-4">
              <h3 className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                核心優勢
              </h3>
              <p className="mt-2 text-sm leading-6">
                {SHORT_DIMENSIONS[strongestDimension[0]] ?? strongestDimension[0]}；協作傾向為「
                {result.communicationTendency}」。
              </p>
            </article>
            <article className="rounded-md border p-4">
              <h3 className="flex items-center gap-2 font-bold">
                <GraduationCap className="h-4 w-4 text-primary" />
                待補能力
              </h3>
              <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-muted-foreground">
                {primary.gaps.map((gap) => (
                  <li key={gap}>{gap}</li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">
                建議微課程：{recommendedCourses.map((course) => course.title).join("、")}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Link
                  to="/athlete/farm"
                  className="inline-flex items-center gap-1 text-sm font-bold text-primary"
                >
                  前往微課程補強 <ArrowRight className="h-4 w-4" />
                </Link>
                <span className="text-xs text-muted-foreground">
                  已完成 {completedGaps.length}/{recommendedCourses.length} 門
                </span>
              </div>
            </article>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-primary/5 p-4">
            <div>
              <p className="font-bold">
                {primary.name}準備度：{primary.preparation}%
              </p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                完成相關課程可提高準備度、累積 EXP；達 75% 並完訓後解鎖面試資格。
              </p>
            </div>
            {primary.interviewUnlocked && (
              <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-3 py-2 text-xs font-bold text-primary">
                <ShieldCheck className="h-4 w-4" />
                已解鎖面試資格
              </span>
            )}
          </div>
          <div className="rounded-md border border-amber-500/30 bg-amber-500/5 p-4 text-xs leading-5 text-muted-foreground">
            <p className="font-bold text-foreground">規則式示範，不作為自動錄取依據</p>
            <p className="mt-1">企業預設只看到匿名能力摘要；個資需運動員同意後才會解鎖。</p>
          </div>
        </>
      )}
    </section>
  );
}

function BEHAVIOR_FOR_ROLE(roleName: string) {
  if (roleName.includes("文件")) return "版本控管、分類與細節校對";
  if (roleName.includes("行政助理") || roleName.includes("行政人員")) return "SOP 執行與資料整理";
  if (roleName.includes("行政主管")) return "行政制度設計與跨部門資源協調";
  if (roleName.includes("總務")) return "採購流程與資產管理";
  if (roleName.includes("秘書")) return "動態協調、資訊對齊與機密管理";
  if (roleName.includes("人資") || roleName.includes("招募")) return "人事流程與人才評估";
  if (roleName.includes("經營") || roleName.includes("營運")) return "營運指標與流程改善";
  if (roleName.includes("專案")) return "時程追蹤與利害關係人溝通";
  if (roleName.includes("活動")) return "活動流程、現場應變與廠商管理";
  return "受眾洞察、品牌溝通與成效追蹤";
}

function lowestDimensionFor(roleName: string, result: RoleFitResult) {
  const role = result.roles.find((item) => item.name === roleName);
  if (!role) return null;
  return (
    Object.entries(role.weights)
      .map(([dimension, weight]) => ({
        dimension: dimension as BehaviorDimension,
        gap: weight - result.behavior[dimension as BehaviorDimension],
      }))
      .sort((a, b) => b.gap - a.gap)[0]?.dimension ?? null
  );
}

const SHORT_COMPACT_DIMENSIONS: Record<string, string> = {
  動態協調應變: "動態協調",
  資訊敏感與向上對齊: "資訊對齊",
  流程規範與細緻度: "流程細緻",
  自主推進與跨部門溝通: "跨部門",
};

const SHORT_DIMENSIONS: Record<string, string> = {
  動態協調應變: "動態協調",
  資訊敏感與向上對齊: "資訊／向上對齊",
  流程規範與細緻度: "流程／細緻度",
  自主推進與跨部門溝通: "自主／跨部門溝通",
};
