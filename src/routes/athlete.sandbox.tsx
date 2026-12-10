import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Activity, CheckCircle2, CircleCheck, Clock3, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore, type Scenario } from "@/lib/store";
import { createComprehensiveExam, SANDBOX_DEPARTMENTS } from "@/lib/sandbox-bank";
import { RoleFitReport } from "@/components/RoleFitReport";

export const Route = createFileRoute("/athlete/sandbox")({
  head: () => ({ meta: [{ title: "職能沙盒｜SecondHalf" }, { name: "description", content: "完成五大職能情境盲測，探索你的職場潛能。" }] }),
  component: Sandbox,
});

type Draft = { choice: number | "other" | null; text: string };
function Sandbox() {
  const { scenarios, pendingAnswers, enterpriseEvaluations, submitSandboxTest, showToast, jobRequirements, passed, hydrated } = useStore();
  // 等 localStorage 讀進 store 之後才抽題，否則企業自訂題目不會進到題目池。
  const [exam, setExam] = useState<Scenario[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  // 每題各自的耗時：從題目卡片進入畫面（或上一題作答完）起算，到第一次選擇答案為止。
  const questionViewedAt = useRef<Record<string, number>>({});
  const questionDecisionSeconds = useRef<Record<string, number>>({});
  const lastDecisionAt = useRef(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [sentTestId, setSentTestId] = useState<string | null>(null);
  // 按「重新抽題挑戰」後，隱藏已看過的那一筆測驗結果，回到答題畫面。
  const [dismissedTestId, setDismissedTestId] = useState<string | null>(null);
  const savedTest = useMemo(() => {
    const latestTestId = [...pendingAnswers].filter((answer) => answer.athleteId === "SH-012" && answer.testId).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0]?.testId;
    return latestTestId ? pendingAnswers.filter((answer) => answer.testId === latestTestId) : [];
  }, [pendingAnswers]);
  const savedTestId = savedTest[0]?.testId ?? null;
  const activeTestId = sentTestId ?? (savedTestId !== dismissedTestId ? savedTestId : null);
  const submitted = activeTestId ? pendingAnswers.filter((answer) => answer.testId === activeTestId).sort((a, b) => a.submittedAt.localeCompare(b.submittedAt)) : [];
  const finalEval = submitted.map((answer) => enterpriseEvaluations.find((evaluation) => evaluation.pendingAnswerId === answer.id)).find(Boolean);

  useEffect(() => {
    if (hydrated && exam.length === 0) setExam(createComprehensiveExam(scenarios));
  }, [hydrated, scenarios, exam.length]);

  useEffect(() => {
    questionViewedAt.current = {};
    questionDecisionSeconds.current = {};
    lastDecisionAt.current = performance.now();
    if (typeof IntersectionObserver === "undefined" || exam.length === 0) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const id = (entry.target as HTMLElement).dataset.questionId;
        if (entry.isIntersecting && id && questionViewedAt.current[id] === undefined) questionViewedAt.current[id] = performance.now();
      }
    }, { threshold: 0.5 });
    document.querySelectorAll("[data-question-id]").forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [exam, submitted.length]);

  const updateDraft = (id: string, patch: Partial<Draft>) => {
    if (patch.choice !== undefined && questionDecisionSeconds.current[id] === undefined) {
      const now = performance.now();
      const start = Math.max(questionViewedAt.current[id] ?? 0, lastDecisionAt.current);
      questionDecisionSeconds.current[id] = Math.max(1, Math.round((now - start) / 1000));
      lastDecisionAt.current = now;
    }
    setDrafts((previous) => ({ ...previous, [id]: { choice: null, text: "", ...previous[id], ...patch } }));
  };
  const submit = () => {
    if (exam.length !== SANDBOX_DEPARTMENTS.length || exam.some((question) => { const draft = drafts[question.id]; return !draft || draft.choice === null || (draft.choice === "other" && !draft.text.trim()); })) return;
    setAnalyzing(true);
    window.setTimeout(() => {
      const answers = exam.map((question) => {
        const draft = drafts[question.id]!; const custom = draft.choice === "other"; const answerText = custom ? draft.text.trim() : question.options[draft.choice as number] ?? "";
        return { scenarioId: question.id, title: question.title, roleTag: question.roleTag || question.role, question: question.question, options: question.options, selectedOption: custom ? null : draft.choice as number, customAnswer: custom ? draft.text.trim() : "", answerText, decisionSeconds: questionDecisionSeconds.current[question.id] ?? 1 };
      });
      const testId = crypto.randomUUID();
      submitSandboxTest(answers, testId);
      setSentTestId(testId); setAnalyzing(false); showToast("測驗完成，已送交企業評估。");
    }, 2500);
  };
  const startNewExam = () => { setExam(createComprehensiveExam(scenarios)); setDrafts({}); setDismissedTestId(activeTestId); setSentTestId(null); };
  const allAnswered = exam.length === SANDBOX_DEPARTMENTS.length && exam.every((question) => drafts[question.id]?.choice !== null && drafts[question.id] !== undefined && (drafts[question.id]?.choice !== "other" || Boolean(drafts[question.id]?.text.trim())));

  return <div className="space-y-6">
    {submitted.length > 0 && <RoleFitReport answers={submitted} requirements={jobRequirements} completedCourseIds={passed} />}
    <div><p className="text-sm font-bold tracking-widest text-primary">CAREER SANDBOX · COMPREHENSIVE BLIND TEST</p><h1 className="text-4xl font-bold md:text-5xl">職能沙盒</h1><p className="mt-2 text-muted-foreground">綜合企業情境挑戰：每個情境來自不同工作面向，職位標籤不會對你公開。</p></div>
    <section className="panel border-l-4 border-l-primary p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold text-primary">COMPREHENSIVE BLIND TEST</p><h2 className="mt-1 text-xl font-bold">五大職能綜合情境測驗卷</h2><p className="mt-1 text-sm text-muted-foreground">每次測驗從各部門題庫中隨機抽取一題，共 {exam.length} 題。請依實際想法作答。</p></div><span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{exam.length} 題 · 盲測</span></div></section>
    {submitted.length > 0 ? <section className="panel p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="flex items-center gap-2 font-bold text-primary"><CheckCircle2 className="h-5 w-5" />測驗完成，已送交企業評估</p><p className="mt-2 text-sm text-muted-foreground">企業人資將依原始作答進行閱卷，評估結果會同步至戰績中心。</p></div>{finalEval ? <Link className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground" to="/athlete" hash="offers">查看企業評估結果</Link> : <span className="inline-flex items-center gap-2 rounded-full bg-gold/20 px-3 py-2 text-xs font-bold"><Clock3 className="h-4 w-4" />企業評估中</span>}</div><div className="mt-5 space-y-3">{submitted.map((answer, index) => <article key={answer.id} className="rounded-lg bg-secondary p-4"><p className="text-xs font-bold text-primary">情境 {index + 1} · 綜合挑戰</p><h3 className="mt-1 font-bold">{answer.question}</h3><p className="mt-2 text-sm"><b>你的作答：</b>{answer.answerText}</p></article>)}</div><Button variant="outline" className="mt-5" onClick={startNewExam}>重新抽題挑戰</Button></section> : exam.length === 0 ? <section className="panel p-6 text-sm text-muted-foreground">題目準備中…</section> : <section className="space-y-4">{exam.map((challenge, index) => { const draft = drafts[challenge.id] ?? { choice: null, text: "" }; return <article key={challenge.id} data-question-id={challenge.id} className="panel p-5 md:p-6"><div className="flex items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 font-display font-bold text-primary">{String(index + 1).padStart(2, "0")}</span><div><p className="text-xs font-bold tracking-widest text-primary">綜合企業情境挑戰</p><p className="text-xs text-muted-foreground">盲測情境 · {challenge.isFollowUp ? "進階題" : "情境案例"}</p></div></div><h3 className="mt-4 text-lg font-bold leading-7">{challenge.question}</h3><div className="mt-4 grid gap-2">{challenge.options.map((option, optionIndex) => <button key={option} type="button" aria-pressed={draft.choice === optionIndex} onClick={() => updateDraft(challenge.id, { choice: optionIndex })} className={`flex items-start gap-3 rounded-lg border p-3 text-left text-sm transition ${draft.choice === optionIndex ? "border-primary bg-primary/5" : "hover:border-primary/50"}`}><span className="font-display font-bold text-primary">{String.fromCharCode(65 + optionIndex)}</span><span>{option}</span></button>)}<button type="button" aria-pressed={draft.choice === "other"} onClick={() => updateDraft(challenge.id, { choice: "other" })} className={`flex items-center gap-3 rounded-lg border p-3 text-left text-sm transition ${draft.choice === "other" ? "border-primary bg-primary/5" : "hover:border-primary/50"}`}><span className="font-display font-bold text-primary">＋</span>其他，我有不同的作法</button></div>{draft.choice === "other" && <label className="mt-3 block text-sm font-semibold">補充你的具體作法<textarea rows={4} maxLength={1200} className="mt-2 resize-y" value={draft.text} onChange={(event) => updateDraft(challenge.id, { text: event.target.value })} placeholder="請輸入您的具體作法與想法..." /><span className="mt-1 block text-right text-xs text-muted-foreground">{draft.text.length}/1200</span></label>}</article>; })}<div className="panel flex flex-wrap items-center justify-between gap-3 p-5"><p className="text-sm text-muted-foreground">完成所有 {exam.length} 題即可提交，企業會收到原始作答紀錄供人工閱卷。</p><Button disabled={!allAnswered} onClick={submit}><Send className="h-4 w-4" />提交綜合測驗</Button></div></section>}
    {analyzing && <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-950/95 p-6 text-center text-white backdrop-blur"><div className="relative flex h-40 w-40 items-center justify-center"><span className="absolute inset-0 animate-ping rounded-full border border-cyan-300/40" /><span className="absolute inset-3 animate-[spin_3s_linear_infinite] rounded-full border-2 border-transparent border-t-cyan-300 border-r-blue-400" /><span className="absolute inset-7 rounded-full border border-cyan-200/40 shadow-[0_0_60px_rgba(34,211,238,0.4)]" /><Activity className="h-12 w-12 animate-pulse text-cyan-200" /><span className="absolute -bottom-3 rounded-full bg-cyan-300/15 px-3 py-1 text-xs text-cyan-100">ASSESSMENT</span></div><h2 className="mt-10 text-xl font-bold md:text-2xl">正在整理作答紀錄...</h2><p className="mt-3 max-w-md text-sm text-slate-300">測驗內容將以原始作答提供企業人工閱卷，不自動產生能力分數。</p><div className="mt-6 flex items-center gap-2 text-xs text-cyan-100"><Sparkles className="h-4 w-4 animate-pulse" />保留原始作答供企業檢視</div></div>}
  </div>;
}
