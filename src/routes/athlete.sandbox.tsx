import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Activity, CheckCircle2, CircleCheck, Clock3, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore, type Scenario } from "@/lib/store";
import { createComprehensiveExam, SANDBOX_DEPARTMENTS } from "@/lib/sandbox-bank";
import { RoleFitReport } from "@/components/RoleFitReport";
import { VALID_ANSWER_ERROR, validateCustomAnswer } from "@/lib/answer-validation";

export const Route = createFileRoute("/athlete/sandbox")({
  head: () => ({
    meta: [
      { title: "職能沙盒｜SecondHalf" },
      { name: "description", content: "完成五大職能情境盲測，探索你的職場潛能。" },
    ],
  }),
  component: Sandbox,
});

type Draft = { choice: number | "other" | null; text: string };
function Sandbox() {
  const {
    scenarios,
    pendingAnswers,
    enterpriseEvaluations,
    submitSandboxTest,
    clearSandboxAttempt,
    showToast,
    jobRequirements,
    passed,
    sandboxHistory,
    activeAthleteId,
  } = useStore();
  const athleteId = activeAthleteId ?? "SH-012";
  const [exam, setExam] = useState<Scenario[]>(() =>
    createComprehensiveExam(scenarios, Math.random, athleteId),
  );
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [draftErrors, setDraftErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const questionStartedAt = useRef<Record<string, number>>({});
  const answerDecisionSeconds = useRef<Record<string, number>>({});
  const [analyzing, setAnalyzing] = useState(false);
  const [sentTestId, setSentTestId] = useState<string | null>(null);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);
  const savedTest = useMemo(() => {
    const latestTestId = [...pendingAnswers]
      .filter((answer) => answer.athleteId === athleteId && answer.testId)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0]?.testId;
    return latestTestId ? pendingAnswers.filter((answer) => answer.testId === latestTestId) : [];
  }, [athleteId, pendingAnswers]);
  const activeTestId = sentTestId ?? savedTest[0]?.testId ?? null;
  const currentHistory = sandboxHistory.find((entry) => entry.id === activeTestId);
  const selectedHistory = sandboxHistory.find((entry) => entry.id === selectedHistoryId);
  const submitted = activeTestId
    ? pendingAnswers
        .filter((answer) => answer.testId === activeTestId)
        .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))
    : [];
  const finalEval = submitted
    .map((answer) =>
      enterpriseEvaluations.find((evaluation) => evaluation.pendingAnswerId === answer.id),
    )
    .find(Boolean);

  useEffect(() => {
    if (submitted.length === 0) {
      setExam(createComprehensiveExam(scenarios, Math.random, athleteId));
    }
  }, [activeTestId, athleteId, scenarios, submitted.length]);

  useEffect(() => {
    questionStartedAt.current = Object.fromEntries(
      exam.map((question) => [question.id, performance.now()]),
    );
  }, [exam]);

  const updateDraft = (id: string, patch: Partial<Draft>) => {
    if (patch.choice !== undefined && patch.choice !== null) {
      const startedAt = questionStartedAt.current[id] ?? performance.now();
      if (answerDecisionSeconds.current[id] === undefined) {
        answerDecisionSeconds.current[id] = Math.min(
          60,
          Math.max(1, Math.round((performance.now() - startedAt) / 1000)),
        );
      }
    }
    setDrafts((previous) => ({
      ...previous,
      [id]: { choice: null, text: "", ...previous[id], ...patch },
    }));
    setDraftErrors((previous) => ({ ...previous, [id]: "" }));
    setSubmitError("");
  };
  const submit = () => {
    if (exam.length !== SANDBOX_DEPARTMENTS.length) {
      setSubmitError("作答資料不足，請完整填答情境內容後再進行分析");
      return;
    }
    const errors: Record<string, string> = {};
    const incompleteIds: number[] = [];
    exam.forEach((question, index) => {
      const draft = drafts[question.id];
      if (!draft || draft.choice === null) {
        incompleteIds.push(index + 1);
        return;
      }
      if (draft.choice === "other") {
        const error = validateCustomAnswer(draft.text);
        if (error) {
          errors[question.id] = error;
          incompleteIds.push(index + 1);
        }
      }
    });
    setDraftErrors(errors);
    if (incompleteIds.length > 0) {
      setSubmitError(
        `第 ${incompleteIds.join("、")} 題尚未完成有效作答，請修正後再送出。${Object.values(errors)[0] ? ` ${VALID_ANSWER_ERROR}` : ""}`,
      );
      showToast("作答未送出，請確認紅字提示後再試一次。");
      return;
    }
    setAnalyzing(true);
    window.setTimeout(() => {
      const answers = exam.map((question) => {
        const draft = drafts[question.id]!;
        const custom = draft.choice === "other";
        const answerText = custom
          ? draft.text.trim()
          : (question.options[draft.choice as number] ?? "");
        return {
          scenarioId: question.id,
          title: question.title,
          roleTag: question.roleTag || question.role,
          question: question.question,
          options: question.options,
          selectedOption: custom ? null : (draft.choice as number),
          customAnswer: custom ? draft.text.trim() : "",
          answerText,
          decisionSeconds: Math.min(
            60,
            answerDecisionSeconds.current[question.id] ??
              Math.max(
                1,
                Math.round(
                  (performance.now() -
                    (questionStartedAt.current[question.id] ?? performance.now())) /
                    1000,
                ),
              ),
          ),
        };
      });
      const testId = crypto.randomUUID();
      submitSandboxTest(answers, testId);
      setSentTestId(testId);
      setAnalyzing(false);
      showToast("測驗完成，分析結果已同步至企業人才管線並保存。");
    }, 2500);
  };
  const startNewExam = () => {
    clearSandboxAttempt();
    setExam(createComprehensiveExam(scenarios, Math.random, athleteId));
    setDrafts({});
    setDraftErrors({});
    setSubmitError("");
    setSentTestId(null);
    setSelectedHistoryId(null);
  };
  const allAnswered =
    exam.length === SANDBOX_DEPARTMENTS.length &&
    exam.every((question) => {
      const draft = drafts[question.id];
      if (!draft || draft.choice === null) return false;
      return draft.choice !== "other" || validateCustomAnswer(draft.text) === null;
    });

  return (
    <div className="space-y-6">
      {submitted.length > 0 && (
        <RoleFitReport
          answers={currentHistory?.answers ?? submitted}
          requirements={currentHistory?.requirements ?? jobRequirements}
          completedCourseIds={passed}
          resultOverride={currentHistory?.analysis}
        />
      )}
      <div>
        <p className="text-sm font-bold tracking-widest text-primary">
          CAREER SANDBOX · COMPREHENSIVE BLIND TEST
        </p>
        <h1 className="page-title text-4xl font-bold md:text-5xl">職能沙盒</h1>
        <p className="mt-2 text-muted-foreground">
          綜合企業情境挑戰：每個情境來自不同工作面向，職位標籤不會對你公開。
        </p>
      </div>
      <section className="panel border-l-4 border-l-primary p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-primary">COMPREHENSIVE BLIND TEST</p>
            <h2 className="mt-1 text-xl font-bold">五大職能綜合情境測驗卷</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              每次測驗從各部門題庫中隨機抽取一題，共 {exam.length} 題。請依實際想法作答。
            </p>
          </div>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
            {exam.length} 題 · 盲測
          </span>
        </div>
      </section>
      {submitted.length > 0 ? (
        <section className="panel p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 font-bold text-primary">
                <CheckCircle2 className="h-5 w-5" />
                測驗完成，已送交企業評估
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                本次選項、自填內容與作答耗時已轉成適配分析，並同步至企業人才管線及歷史紀錄。
              </p>
            </div>
            {finalEval ? (
              <Link
                className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground"
                to="/athlete"
                hash="offers"
              >
                查看企業評估結果
              </Link>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-full bg-gold/20 px-3 py-2 text-xs font-bold">
                <Clock3 className="h-4 w-4" />
                企業評估中
              </span>
            )}
          </div>
          <div className="mt-5 space-y-3">
            {submitted.map((answer, index) => (
              <article key={answer.id} className="rounded-lg bg-secondary p-4">
                <p className="text-xs font-bold text-primary">情境 {index + 1} · 綜合挑戰</p>
                <h3 className="mt-1 font-bold">{answer.question}</h3>
                <p className="mt-2 text-sm">
                  <b>你的作答：</b>
                  {answer.answerText}
                </p>
              </article>
            ))}
          </div>
          <Button variant="outline" className="mt-5" onClick={startNewExam}>
            重新抽題挑戰
          </Button>
        </section>
      ) : (
        <section className="space-y-4">
          {exam.map((challenge, index) => {
            const draft = drafts[challenge.id] ?? { choice: null, text: "" };
            return (
              <article key={challenge.id} className="panel p-5 md:p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 font-display font-bold text-primary">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="text-xs font-bold tracking-widest text-primary">
                      綜合企業情境挑戰
                    </p>
                    <p className="text-xs text-muted-foreground">
                      盲測情境 · {challenge.isFollowUp ? "進階題" : "情境案例"}
                    </p>
                  </div>
                </div>
                <h3 className="mt-4 text-lg font-bold leading-7">{challenge.question}</h3>
                <div className="mt-4 grid gap-2">
                  {challenge.options.map((option, optionIndex) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={draft.choice === optionIndex}
                      onClick={() => updateDraft(challenge.id, { choice: optionIndex })}
                      className={`flex items-start gap-3 rounded-lg border p-3 text-left text-sm transition ${draft.choice === optionIndex ? "border-primary bg-primary/5" : "hover:border-primary/50"}`}
                    >
                      <span className="font-display font-bold text-primary">
                        {String.fromCharCode(65 + optionIndex)}
                      </span>
                      <span>{option}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-pressed={draft.choice === "other"}
                    onClick={() => updateDraft(challenge.id, { choice: "other" })}
                    className={`flex items-center gap-3 rounded-lg border p-3 text-left text-sm transition ${draft.choice === "other" ? "border-primary bg-primary/5" : "hover:border-primary/50"}`}
                  >
                    <span className="font-display font-bold text-primary">＋</span>
                    其他，我有不同的作法
                  </button>
                </div>
                {draft.choice === "other" && (
                  <label className="mt-3 block text-sm font-semibold">
                    補充你的具體作法
                    <textarea
                      required
                      rows={4}
                      maxLength={1200}
                      aria-invalid={Boolean(draftErrors[challenge.id])}
                      className="mt-2 resize-y"
                      value={draft.text}
                      onChange={(event) => updateDraft(challenge.id, { text: event.target.value })}
                      placeholder="請輸入至少 15 個有效字元的具體作法..."
                    />
                    <div className="mt-1 flex items-start justify-between gap-3">
                      <span className="text-xs text-destructive">
                        {draftErrors[challenge.id] ?? ""}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {draft.text.trim().length}/1200
                      </span>
                    </div>
                  </label>
                )}
              </article>
            );
          })}
          <div className="panel flex flex-wrap items-center justify-between gap-3 p-5">
            <div className="min-w-0 flex-1">
              <p className="text-sm text-muted-foreground">
                完成所有 {exam.length} 題即可提交，企業會收到原始作答紀錄供人工閱卷。
              </p>
              {submitError && (
                <p role="alert" className="mt-2 text-sm font-semibold text-destructive">
                  {submitError}
                </p>
              )}
            </div>
            <Button onClick={submit}>
              <Send className="h-4 w-4" />
              提交綜合測驗
            </Button>
          </div>
        </section>
      )}
      {analyzing && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-950/95 p-6 text-center text-white backdrop-blur">
          <div className="relative flex h-40 w-40 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-full border border-cyan-300/40" />
            <span className="absolute inset-3 animate-[spin_3s_linear_infinite] rounded-full border-2 border-transparent border-t-cyan-300 border-r-blue-400" />
            <span className="absolute inset-7 rounded-full border border-cyan-200/40 shadow-[0_0_60px_rgba(34,211,238,0.4)]" />
            <Activity className="h-12 w-12 animate-pulse text-cyan-200" />
            <span className="absolute -bottom-3 rounded-full bg-cyan-300/15 px-3 py-1 text-xs text-cyan-100">
              ASSESSMENT
            </span>
          </div>
          <h2 className="mt-10 text-xl font-bold md:text-2xl">正在分析作答紀錄...</h2>
          <p className="mt-3 max-w-md text-sm text-slate-300">
            正依照每題選項、自填內容與決策耗時整理職能指標及職務適配比例。
          </p>
          <div className="mt-6 flex items-center gap-2 text-xs text-cyan-100">
            <Sparkles className="h-4 w-4 animate-pulse" />
            分析快照與作答明細同步保存
          </div>
        </div>
      )}
      <section className="panel space-y-4 p-5" aria-label="歷史測驗紀錄">
        <div>
          <p className="text-xs font-bold tracking-widest text-primary">SANDBOX HISTORY</p>
          <h2 className="mt-1 text-xl font-bold">歷史測驗紀錄</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            每次送出都會保存題目、作答內容、作答耗時與當次分析，可隨時回看。
          </p>
        </div>
        {sandboxHistory.filter((entry) => entry.athleteId === athleteId).length === 0 ? (
          <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
            尚無已完成的測驗紀錄。
          </p>
        ) : (
          <div className="space-y-2">
            {sandboxHistory
              .filter((entry) => entry.athleteId === athleteId)
              .map((entry) => {
                const topRole = entry.analysis.roles[0];
                return (
                  <button
                    key={entry.id}
                    type="button"
                    aria-pressed={selectedHistoryId === entry.id}
                    onClick={() =>
                      setSelectedHistoryId((previous) => (previous === entry.id ? null : entry.id))
                    }
                    className={`flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-left ${selectedHistoryId === entry.id ? "border-primary bg-primary/5" : "hover:border-primary/50"}`}
                  >
                    <span>
                      <b>{new Date(entry.submittedAt).toLocaleString("zh-TW")}</b>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {entry.answers.length} 題 · {entry.analysis.familyName}
                      </span>
                    </span>
                    <span className="text-sm font-semibold text-primary">
                      主匹配 {topRole?.name ?? "—"} {topRole?.percentage ?? 0}%
                    </span>
                  </button>
                );
              })}
          </div>
        )}
        {selectedHistory && (
          <div className="space-y-4 border-t pt-4">
            <RoleFitReport
              answers={selectedHistory.answers}
              requirements={selectedHistory.requirements}
              completedCourseIds={passed}
              resultOverride={selectedHistory.analysis}
            />
            <div className="space-y-3">
              <h3 className="font-bold">當次作答明細</h3>
              {selectedHistory.answers.map((answer, index) => (
                <article key={answer.id} className="rounded-lg bg-secondary p-4">
                  <p className="text-xs font-bold text-primary">
                    第 {index + 1} 題 · {answer.title}
                  </p>
                  <h4 className="mt-1 font-semibold">{answer.question}</h4>
                  <p className="mt-2 text-sm">
                    <b>你的作答：</b>
                    {answer.answerText}
                  </p>
                  {answer.selectedOption !== null && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      選項 {String.fromCharCode(65 + answer.selectedOption)} ·{" "}
                      {answer.options[answer.selectedOption]}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">
                    作答耗時：{answer.decisionSeconds ?? "未記錄"} 秒
                  </p>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
