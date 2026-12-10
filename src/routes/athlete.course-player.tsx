import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, BookOpen, CheckCircle2, CirclePlay, Clock3, Lock, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DemoPageGuide } from "@/components/DemoPageGuide";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/athlete/course-player")({
  head: () => ({ meta: [{ title: "敏捷專案管理實戰｜SecondHalf 課程播放器" }] }),
  component: CoursePlayer,
});

const CHAPTERS = [
  { id: 0, title: "CH1. 觀念轉譯：敏捷開發與賽場戰術的共鳴", duration: "影片 15 mins", notes: ["敏捷開發以短週期回饋取代一次性長期計畫。", "如同賽場戰術，團隊要根據現場變化協作調整。", "每個衝刺都設定清楚、可檢驗的目標。"] },
  { id: 1, title: "CH2. 工具實戰：Scrum 框架與日常看板管理", duration: "影片 20 mins", notes: ["Scrum 以產品待辦清單、衝刺規劃與每日同步建立節奏。", "看板讓工作狀態透明，及早發現阻塞並重新分配資源。", "回顧會議將經驗轉化為下一輪可執行的改善。"] },
  { id: 2, title: "CH3. 期末檢定：鋒線科技實戰情境測驗", duration: "測驗", notes: [] },
];
const QUIZ = [
  { question: "在 Scrum 的衝刺規劃會議 (Sprint Planning) 中，團隊需要決定接下來兩週的目標。這最像運動員在賽場上的哪一種行為？", choices: ["賽後的檢討會議", "賽前與教練共同擬定本場比賽的進攻戰術", "在場邊接受防護員治療"], answer: 1 },
  { question: "當專案進行到一半，客戶突然要求更改核心功能（如同對手臨時變陣），敏捷團隊的最佳應對方式是？", choices: ["拒絕更改，死守原本的戰術板", "評估變更的價值與風險，在下一次衝刺中靈活調整對策", "暫停所有工作等待主管指示"], answer: 1 },
];

function CoursePlayer() {
  const { courseProgress, passed, setCourseProgress, completeCourse, showToast } = useStore();
  const navigate = useNavigate();
  const storedProgress = passed.includes("pm") ? 100 : courseProgress["pm"] ?? 0;
  const initialChapter = storedProgress >= 66 ? 2 : storedProgress >= 33 ? 1 : 0;
  const [chapter, setChapter] = useState(initialChapter);
  const [answers, setAnswers] = useState<number[]>([]);
  const [quizError, setQuizError] = useState("");
  const [certificateOpen, setCertificateOpen] = useState(false);
  const [passedQuiz, setPassedQuiz] = useState(false);
  const unlockedThrough = storedProgress >= 66 ? 2 : storedProgress >= 33 ? 1 : 0;
  const progress = passed.includes("pm") ? 100 : storedProgress;

  const finishChapter = () => {
    if (chapter === 0) { setCourseProgress("pm", Math.max(progress, 33)); setChapter(1); showToast("CH1 完成！已解鎖 Scrum 工具實戰。"); }
    else if (chapter === 1) { setCourseProgress("pm", Math.max(progress, 66)); setChapter(2); showToast("CH2 完成！已解鎖期末情境測驗。"); }
  };
  const submitQuiz = () => {
    if (answers.length !== QUIZ.length || answers.some((answer, index) => answer !== QUIZ[index]?.answer)) { setQuizError("答案尚未全對，再試一次！"); return; }
    setQuizError(""); setPassedQuiz(true); setCertificateOpen(true);
  };
  const closeCertificate = () => {
    completeCourse({ id: "course-pm", name: "敏捷專案管理實戰 完訓", icon: "📋" }, "pm");
    setCourseProgress("pm", 100);
    setCertificateOpen(false);
    showToast("保障面試憑證已加入戰績中心，完成課程獲得 +150 EXP！");
    void navigate({ to: "/athlete/farm" });
  };

  return <div className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-background text-foreground">
    <header className="sticky top-0 z-20 border-b bg-surface/95 px-4 py-3 backdrop-blur md:px-8"><div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-4"><Link to="/athlete/farm" className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold hover:bg-accent"><ArrowLeft className="h-4 w-4" />返回農場</Link><div className="min-w-0 flex-1"><p className="truncate font-bold">敏捷專案管理實戰</p><p className="text-xs text-muted-foreground">鋒線科技 · 專案管理第二專長</p></div><span className="font-display text-sm font-bold text-primary">{progress}%</span></div><div className="mx-auto mt-3 h-2 max-w-[1600px] overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${progress}%` }} /></div></header>
    <main className="mx-auto grid w-full max-w-[1600px] flex-1 gap-5 p-4 md:p-8 lg:grid-cols-[minmax(0,7fr)_minmax(280px,3fr)]">
      <div className="lg:col-span-2"><DemoPageGuide /></div>
      <section className="min-w-0">
        {chapter === 2 ? <div className="panel p-5 md:p-8"><div className="flex items-center gap-2 text-sm font-bold text-primary"><BookOpen className="h-4 w-4" />期末檢定 · 通過分數 80 分</div><h1 className="mt-2 text-2xl font-bold">鋒線科技實戰情境測驗</h1><p className="mt-2 text-sm text-muted-foreground">請回答以下兩題，全部答對即可取得企業保障面試憑證。</p><div className="mt-6 space-y-6">{QUIZ.map((item, qIndex) => <fieldset key={item.question} className="rounded-xl border p-4 md:p-5"><legend className="px-2 font-semibold">Q{qIndex + 1}：{item.question}</legend><div className="mt-3 space-y-2">{item.choices.map((choice, choiceIndex) => <label key={choice} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${answers[qIndex] === choiceIndex ? "border-primary bg-primary/5" : "hover:border-primary/50"}`}><input type="radio" name={`quiz-${qIndex}`} checked={answers[qIndex] === choiceIndex} onChange={() => setAnswers((previous) => { const next = [...previous]; next[qIndex] = choiceIndex; return next; })} className="mt-1 accent-primary" /><span><b>({String.fromCharCode(65 + choiceIndex)})</b> {choice}</span></label>)}</div></fieldset>)}</div>{quizError && <p role="alert" className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">{quizError}</p>}<Button className="mt-6 w-full" disabled={passedQuiz || answers.length !== QUIZ.length} onClick={submitQuiz}>提交期末測驗</Button></div> : <>
          <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl border bg-slate-950 text-white shadow-xl"><div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-700 via-slate-900 to-slate-950 opacity-80" /><div className="relative text-center"><div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-white/30 bg-white/10 backdrop-blur"><Play className="ml-1 h-9 w-9 fill-white" /></div><p className="mt-4 text-sm font-semibold tracking-widest text-white/70">SECONDHALF COURSE PLAYER</p><p className="mt-2 text-lg font-bold">模擬課程影片 · {CHAPTERS[chapter]?.duration}</p></div><span className="absolute bottom-4 left-4 rounded bg-black/50 px-2 py-1 text-xs">▶ 模擬播放</span></div>
          <div className="mt-6 panel p-5 md:p-7"><p className="text-xs font-bold tracking-widest text-primary">CHAPTER {chapter + 1} · {CHAPTERS[chapter]?.duration}</p><h1 className="mt-2 text-2xl font-bold md:text-3xl">{CHAPTERS[chapter]?.title}</h1><div className="mt-5 rounded-lg bg-secondary p-4"><h2 className="flex items-center gap-2 font-bold"><BookOpen className="h-4 w-4 text-primary" />本單元講義與重點摘要</h2><ul className="mt-3 space-y-3 text-sm leading-7 text-muted-foreground">{CHAPTERS[chapter]?.notes.map((note) => <li key={note} className="flex gap-2"><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-primary" />{note}</li>)}</ul></div><Button className="mt-5 w-full sm:w-auto" disabled={progress >= (chapter === 0 ? 33 : 66)} onClick={finishChapter}><CheckCircle2 className="h-4 w-4" />{progress >= (chapter === 0 ? 33 : 66) ? "本單元已完成" : "完成本單元"}</Button></div>
        </>}
      </section>
      <aside className="panel h-fit overflow-hidden"><div className="border-b p-5"><p className="text-xs font-bold tracking-widest text-primary">COURSE CONTENT</p><h2 className="mt-1 text-xl font-bold">課程章節</h2><div className="mt-4 flex items-center justify-between text-xs"><span>整體學習進度</span><b>{progress}%</b></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} /></div></div><nav className="space-y-2 p-3">{CHAPTERS.map((item) => { const unlocked = item.id <= unlockedThrough; const done = item.id < unlockedThrough || passed.includes("pm"); return <button key={item.id} type="button" disabled={!unlocked} onClick={() => { setChapter(item.id); setQuizError(""); }} className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition ${chapter === item.id ? "border-primary bg-primary/5" : unlocked ? "hover:bg-accent" : "cursor-not-allowed bg-muted/60 text-muted-foreground opacity-60"}`}><span className="mt-0.5">{done ? <CheckCircle2 className="h-4 w-4 text-primary" /> : unlocked ? <CirclePlay className="h-4 w-4 text-primary" /> : <Lock className="h-4 w-4" />}</span><span className="min-w-0"><span className="block text-sm font-bold leading-5">{item.title}</span><span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><Clock3 className="h-3 w-3" />{item.duration}</span>{!unlocked && <span className="mt-1 block text-[11px]">完成前一單元即可解鎖</span>}</span></button>; })}</nav><div className="border-t p-4 text-xs text-muted-foreground">完成全部單元並通過測驗，可取得鋒線科技保障面試憑證。</div></aside>
    </main>
    {certificateOpen && <div className="fixed inset-0 z-[90] flex items-center justify-center overflow-hidden bg-slate-950/80 p-4 backdrop-blur-sm"><div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">{Array.from({ length: 48 }, (_, index) => <i key={index} className="absolute h-3 w-2 animate-[confetti-fall_2.8s_ease-in_infinite] rounded-sm" style={{ left: `${(index * 37) % 100}%`, top: `-${(index * 19) % 50}px`, backgroundColor: ["#38bdf8", "#facc15", "#f472b6", "#4ade80"][index % 4], animationDelay: `${(index % 14) * 0.13}s`, transform: `rotate(${index * 31}deg)` }} />)}</div><article role="dialog" aria-modal="true" aria-labelledby="certificate-title" className="relative w-full max-w-lg animate-in zoom-in rounded-3xl border-2 border-gold/60 bg-background p-8 text-center shadow-2xl"><div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gold/20 text-5xl">🏆</div><p className="mt-4 text-xs font-bold tracking-[0.25em] text-primary">COURSE COMPLETION CERTIFICATE</p><h2 id="certificate-title" className="mt-2 text-3xl font-black">恭喜完訓！</h2><p className="mt-4 leading-7 text-muted-foreground">您已展現出色的專案敏捷力。系統已為您解鎖【鋒線科技】保障面試資格！</p><div className="my-6 rounded-xl border border-gold/50 bg-gold/10 p-4"><p className="font-bold text-foreground">🎟️ 鋒線科技專案經理保障面試憑證</p><p className="mt-1 text-xs text-muted-foreground">敏捷專案管理實戰 · +150 EXP</p></div><Button className="w-full" onClick={closeCertificate}>領取憑證並返回農場</Button></article></div>}
  </div>;
}
