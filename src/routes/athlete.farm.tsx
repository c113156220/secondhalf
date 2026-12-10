import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, BookOpen, CheckCircle2, Clock3, Lock, Play, RotateCcw, Sparkles } from "lucide-react";
import { Modal } from "@/components/Modal";
import { Button } from "@/components/ui/button";
import { COURSES, type Course } from "@/lib/courses";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/athlete/farm")({
  head: () => ({ meta: [{ title: "訓練農場｜SecondHalf" }, { name: "description", content: "依照職涯目標學習第二專長，追蹤課程進度與企業指派。" }] }),
  component: Farm,
});

type Tab = "recommended" | "inProgress" | "completed";

function Farm() {
  const { completeCourse, passed, courseProgress, acceptedAssignments, acceptCourseAssignment, setCourseProgress, showToast, exp, badges } = useStore();
  const [tab, setTab] = useState<Tab>("recommended");
  const [selected, setSelected] = useState<Course | null>(null);
  const [certificate, setCertificate] = useState<Course | null>(null);
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizError, setQuizError] = useState("");
  const [celebrate, setCelebrate] = useState(false);

  const progressOf = (course: Course) => passed.includes(course.id) ? 100 : courseProgress[course.id] ?? 0;
  const statusOf = (course: Course) => passed.includes(course.id) ? "completed" : progressOf(course) > 0 || acceptedAssignments.includes(course.id) ? "inProgress" : "recommended";
  const isUnlocked = (course: Course) => exp >= course.unlockExp || passed.includes(course.id);
  const visibleCourses = COURSES.filter((course) => isUnlocked(course) && statusOf(course) === tab);
  const acceptAssignment = () => { acceptCourseAssignment("pm"); setCourseProgress("pm", 1); setTab("inProgress"); showToast("已接受鋒線科技專屬指派，課程進度已建立。"); };
  const simulateStudy = () => {
    if (!selected) return;
    const next = Math.min(100, progressOf(selected) + 25);
    setCourseProgress(selected.id, next);
    showToast(next === 100 ? "課程單元已全部完成，請參加期末測驗。" : `學習進度已更新至 ${next}%。`);
  };
  const passMockQuiz = () => {
    if (!selected) return;
    const course = selected;
    completeCourse({ id: `course-${course.id}`, name: `${course.title} 完訓`, icon: course.icon }, course.id);
    setQuizOpen(false); setSelected(null); setCertificate(course); setCelebrate(true); setTimeout(() => setCelebrate(false), 3600);
  };
  const closeCertificate = () => { setCertificate(null); showToast("🎉 完訓憑證與 EXP 已存入戰績中心。"); };

  return <div className="space-y-7">
    <div><p className="text-sm font-bold tracking-widest text-primary">TRAINING FARM</p><h1 className="text-4xl font-bold md:text-5xl">訓練農場</h1><p className="mt-2 text-sm text-muted-foreground">依照職涯目標培養第二專長，逐步解鎖企業機會。</p></div>
    <section className="panel p-5 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs font-bold tracking-widest text-primary">SKILL TREE</p><h2 className="mt-1 text-2xl font-bold">天賦樹・第二專長裝備庫</h2></div>
        <p className="text-sm font-bold text-primary">{exp} EXP</p>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">完成微課程點亮技能節點、領取徽章並累積 EXP，逐步解鎖進階企業承諾課程。</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {COURSES.map((course) => {
          const complete = passed.includes(course.id);
          const unlocked = isUnlocked(course);
          const progress = progressOf(course);
          return <article key={course.id} className={`relative rounded-xl border p-4 transition ${complete ? "border-emerald-500/50 bg-emerald-500/5" : unlocked ? "bg-background" : "bg-muted/40 opacity-80"}`}>
            <div className="flex items-start justify-between gap-2">
              <span className={`flex h-10 w-10 items-center justify-center rounded-full text-xl ${complete ? "bg-emerald-500/15" : unlocked ? "bg-primary/10" : "bg-muted"}`}>{complete ? "✨" : unlocked ? course.icon : <Lock className="h-4 w-4" />}</span>
              <span className="text-right text-[11px] font-semibold text-muted-foreground">{complete ? "已點亮" : unlocked ? "可開始" : `需 ${course.unlockExp} EXP`}</span>
            </div>
            <h3 className="mt-3 font-bold">{course.title}</h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">{course.hours} 認列時數 · {course.mode}</p>
            {unlocked && !complete && <div className="mt-3 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} /></div>}
            {complete && <p className="mt-3 text-xs font-semibold text-emerald-700">✓ 已裝備技能徽章</p>}
          </article>;
        })}
      </div>
      {badges.some((badge) => badge.id === "propivot-bronze") && <p className="mt-4 rounded-lg bg-amber-500/10 p-3 text-sm font-semibold">🥉 ProPivot 銅牌徽章已解鎖：敏捷執行力</p>}
      {COURSES.some((course) => !isUnlocked(course)) && <p className="mt-4 text-xs text-muted-foreground">下一個課程節點將於累積至 {Math.min(...COURSES.filter((course) => !isUnlocked(course)).map((course) => course.unlockExp))} EXP 後開放。</p>}
    </section>

    <div role="tablist" aria-label="課程狀態篩選" className="flex gap-2 overflow-x-auto border-b">{([{ id: "recommended", label: "🎯 為你推薦" }, { id: "inProgress", label: "⏳ 進行中" }, { id: "completed", label: "🏆 已完訓" }] as const).map((item) => <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)} className={`shrink-0 border-b-2 px-4 py-3 text-sm font-bold transition ${tab === item.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>{item.label}{item.id === "inProgress" && <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-xs">{COURSES.filter((course) => isUnlocked(course) && statusOf(course) === "inProgress").length}</span>}</button>)}</div>

    {tab === "recommended" && !passed.includes("pm") && <section className="relative overflow-hidden rounded-2xl border border-sky-300/30 bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-500 p-6 text-white shadow-xl md:p-8"><div className="absolute -right-10 -top-20 h-64 w-64 rounded-full bg-cyan-200/20 blur-3xl" /><div className="relative grid gap-6 md:grid-cols-[1fr_auto] md:items-center"><div><p className="text-xs font-bold tracking-[0.18em] text-cyan-100">企業專屬指派 · FENGXIAN TECHNOLOGY</p><h2 className="mt-2 text-xl font-bold md:text-2xl">🎯 鋒線科技推薦訓練課程</h2><div className="mt-5 flex flex-wrap items-center gap-3"><span className="text-4xl">📋</span><div><p className="text-lg font-bold">敏捷專案管理實戰</p><p className="text-sm text-blue-100">Scrum 敏捷協作・24 小時・企業專案經理職涯路徑</p></div></div><span className="mt-4 inline-flex rounded-full bg-amber-300 px-3 py-1.5 text-xs font-extrabold text-slate-900 shadow">🏆 完訓保障面試</span>{acceptedAssignments.includes("pm") && <span className="ml-2 inline-flex rounded-full border border-white/40 bg-white/10 px-3 py-1.5 text-xs font-bold">✓ 已接受指派</span>}</div><div className="flex flex-wrap gap-2"><Button onClick={acceptAssignment} className="bg-white font-bold text-blue-700 shadow-lg hover:bg-blue-50">{acceptedAssignments.includes("pm") ? "✓ 已接受指派" : "立即接受指派"}<ArrowRight className="h-4 w-4" /></Button><Button variant="outline" onClick={() => setSelected(COURSES[0] ?? null)} className="border-white/60 bg-white/10 text-white hover:bg-white/20">課程詳情</Button></div></div></section>}

    <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{visibleCourses.map((course) => {
      const progress = progressOf(course); const complete = passed.includes(course.id); const started = progress > 0 && !complete;
      return <article key={course.id} className={`panel group relative flex min-h-[290px] flex-col overflow-hidden p-5 transition hover:-translate-y-1 hover:border-primary ${complete ? "opacity-80" : ""}`}>
        <button type="button" onClick={() => { setSelected(course); setQuizOpen(false); setQuizError(""); }} className="flex flex-1 flex-col items-start text-left"><div className="flex w-full items-start justify-between gap-2"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-3xl">{course.icon}</div>{course.promise && <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${course.promise.includes("面試") ? "bg-primary text-primary-foreground" : "bg-gold/20 text-foreground"}`}>{course.promise}</span>}</div><h3 className="mt-4 text-xl font-bold">{course.title}</h3><p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{course.description}</p><div className="mt-4 flex flex-wrap gap-2 text-xs text-muted-foreground"><span className="rounded bg-secondary px-2 py-1">{course.mode}</span><span className="rounded bg-secondary px-2 py-1">{course.hours} 小時</span><span className="rounded bg-secondary px-2 py-1">{course.partner}</span></div><div className="mt-5 w-full"><div className="mb-2 flex justify-between text-xs"><span className="font-semibold">{complete ? "已完訓" : started ? "學習進度" : "尚未開始"}</span><span className="font-bold text-primary">{progress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full transition-all ${complete ? "bg-emerald-500" : "bg-primary"}`} style={{ width: `${progress}%` }} /></div></div></button>
        <div className="mt-4 flex items-center justify-between gap-2"><Button variant={complete ? "outline" : "default"} onClick={() => { setSelected(course); setQuizOpen(false); setQuizError(""); }}>{complete ? "檢視憑證" : started || acceptedAssignments.includes(course.id) ? `繼續學習 (${progress}%)` : "加入課程"}</Button><button type="button" onClick={() => { setSelected(course); setQuizOpen(false); setQuizError(""); }} className="text-xs font-semibold text-primary hover:underline">課程詳情</button></div>
      </article>;
    })}</section>
    {visibleCourses.length === 0 && <div className="panel p-10 text-center"><div className="text-4xl">{tab === "completed" ? "🏆" : "🌱"}</div><h2 className="mt-3 text-xl font-bold">{tab === "completed" ? "還沒有完訓課程" : "目前沒有進行中的課程"}</h2><p className="mt-2 text-sm text-muted-foreground">{tab === "completed" ? "選擇推薦課程開始學習，完成測驗後就能領取憑證。" : "從推薦課程接受指派或加入課程，開始培養第二專長。"}</p><Button className="mt-4" onClick={() => setTab("recommended")}>查看推薦課程</Button></div>}

    <Modal open={selected !== null && !quizOpen} onClose={() => setSelected(null)}>
      {selected && <><div className="-mx-6 -mt-6 mb-5 flex h-36 items-center justify-center bg-gradient-to-br from-blue-700 to-cyan-400 text-6xl text-white">{selected.icon}</div><p className="text-xs font-bold tracking-widest text-primary">COURSE DETAIL</p><h2 className="mt-1 text-3xl font-bold">{selected.title}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{selected.description}</p><div className="mt-4 flex flex-wrap gap-2 text-xs"><span className="rounded bg-secondary px-2 py-1">{selected.mode}課程</span><span className="rounded bg-secondary px-2 py-1">預估 {selected.hours} 小時</span><span className="rounded bg-secondary px-2 py-1">開課企業：{selected.partner}</span></div><div className="mt-5 rounded-lg border bg-secondary/70 p-4"><h3 className="font-bold">📚 課程大綱</h3><ol className="mt-2 list-inside list-decimal space-y-1 text-sm text-muted-foreground">{selected.chapters.map((chapter) => <li key={chapter}>{chapter}</li>)}</ol></div>{selected.promise?.includes("面試") && <div className="mt-4 rounded-lg border border-gold/50 bg-gold/15 p-4 text-sm leading-6"><p className="font-bold">📌 企業承諾</p><p className="mt-1">完成所有章節並於期末測驗獲得 80 分以上，系統將自動派發【{selected.partner}】專案經理面試邀請函。</p></div>}{selected.promise?.includes("補助") && <p className="mt-4 rounded-lg bg-gold/15 p-3 text-sm font-semibold">📌 平台承諾：完成課程及測驗後，可申請全額補助考照。</p>}<div className="mt-5"><div className="mb-2 flex justify-between text-xs"><span>目前課程進度</span><b>{progressOf(selected)}%</b></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progressOf(selected)}%` }} /></div></div><div className="mt-5 flex flex-wrap gap-2">{selected.id === "pm" ? <Link to="/athlete/course-player" onClick={() => acceptCourseAssignment(selected.id)} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary/90"><Play className="h-4 w-4" />開始上課</Link> : passed.includes(selected.id) ? <Button variant="outline" onClick={() => { setCertificate(selected); setSelected(null); }}>檢視完訓憑證</Button> : progressOf(selected) >= 100 ? <Button onClick={() => { setQuizOpen(true); setQuizError(""); }}><BookOpen className="h-4 w-4" />參加期末測驗</Button> : <Button onClick={() => { acceptCourseAssignment(selected.id); simulateStudy(); }}><Play className="h-4 w-4" />{progressOf(selected) === 0 ? "▶️ 模擬觀看課程" : `▶️ 繼續學習（${progressOf(selected)}%）`}</Button>}</div></>}
    </Modal>
    <Modal open={quizOpen && selected !== null} onClose={() => setQuizOpen(false)}><div className="text-4xl">📝</div><h2 className="mt-3 text-2xl font-bold">{selected?.title}｜期末測驗</h2><p className="mt-2 text-sm text-muted-foreground">模擬測驗通過，完成後即可領取課程憑證。</p>{quizError && <p role="alert" className="mt-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{quizError}</p>}<div className="mt-5 flex gap-2"><Button onClick={passMockQuiz}><Sparkles className="h-4 w-4" />模擬測驗通過</Button><Button variant="outline" onClick={() => setQuizError("再試一次") }><RotateCcw className="h-4 w-4" />模擬答錯</Button></div></Modal>
    <Modal open={certificate !== null} onClose={closeCertificate}><div className="text-center"><div className="animate-pop text-7xl">🏆</div><p className="mt-3 text-xs font-bold tracking-widest text-primary">COURSE COMPLETION</p><h2 className="mt-2 text-3xl font-bold">恭喜完訓！</h2><p className="mt-3 text-sm leading-6 text-muted-foreground">您已展現出色的專業能力。系統已將完訓憑證存入您的戰績中心。</p>{certificate?.promise?.includes("面試") && <p className="mt-4 rounded-lg bg-gold/20 p-4 text-sm font-bold">🎟️ {certificate.partner}保障面試資格已解鎖</p>}<p className="mt-2 text-sm font-bold text-primary">+150 EXP</p><Button className="mt-6 w-full" onClick={closeCertificate}>領取憑證</Button></div></Modal>
    {celebrate && <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[80] overflow-hidden">{Array.from({ length: 64 }, (_, index) => <i key={index} className="absolute h-3 w-2 animate-[confetti-fall_3s_ease-in_forwards] rounded-sm" style={{ left: `${(index * 29) % 100}%`, top: `-${(index * 13) % 60}px`, backgroundColor: ["#38bdf8", "#facc15", "#f472b6", "#4ade80", "#a78bfa"][index % 5], animationDelay: `${(index % 20) * 0.08}s`, transform: `rotate(${index * 37}deg)` }} />)}</div>}
  </div>;
}
