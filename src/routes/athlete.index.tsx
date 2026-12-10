import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, Lock, ShieldCheck, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LearningProgress } from "@/components/LearningProgress";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/athlete/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "戰績中心｜SecondHalf" },
      { name: "description", content: "查看賽季學習進度、微證書、企業調閱請求與徽章櫃。" },
      { property: "og:title", content: "戰績中心｜SecondHalf" },
      { property: "og:description", content: "你的職涯賽季進度一目了然。" },
    ],
  }),
  component: Dashboard,
});

const MILESTONES = [
  { exp: 500, label: "專屬頭像框" },
  { exp: 1000, label: "解鎖履歷亮點版位" },
  { exp: 1500, label: "企業內推資格" },
  { exp: 2000, label: "賽季冠軍徽章" },
];
const MAX = 2000;

function Dashboard() {
  const { exp, badges, requests, setRequestStatus: setStatus, enterpriseEvaluations, activateLearningPlan, learningPlans, passed, courseProgress, athleteProfile } = useStore();
  const reqs = requests.filter(r => r.athleteId === "SH-012");
  const pct = Math.min(100, (exp / MAX) * 100);
  const evaluationResults = [...new Map(enterpriseEvaluations.filter(evaluation => evaluation.decision === "interview" || evaluation.decision === "pivot").map(evaluation => [`${evaluation.decision}:${evaluation.createdAt}`, evaluation])).values()];
  const mentorNames: Record<number, string> = { 1: "林志豪｜科技業產品經理", 2: "陳怡君｜外商業務總監", 3: "王建民｜物流營運經理", 4: "張雅婷｜人才發展顧問" };
  const plannedCourses = [...new Set(learningPlans.filter(plan => plan.active).flatMap(plan => plan.courseIds))];
  const plannedDone = plannedCourses.filter(courseId => passed.includes(courseId)).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
        <p className="text-sm font-bold text-sports-orange">SEASON 01</p>
        <h1 className="text-4xl font-bold md:text-5xl">個人戰績中心</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {athleteProfile?.sport === "田徑" ? "準備好起跑了嗎？" : athleteProfile?.sport === "籃球" ? "準備好進入下半場了嗎？" : "每一次訓練，都在累積下一段職涯實力。"}
          {athleteProfile && <span> {athleteProfile.sport}・{athleteProfile.position}・運動 {athleteProfile.years} 年</span>}
        </p>
        </div>
        <Button asChild variant="outline">
          <Link to="/athlete/resume"><FileText className="mr-2 h-4 w-4" />查看我的商業履歷</Link>
        </Button>
      </div>

      <section className="panel p-6" id="season-progress">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-2xl font-bold">第一賽季學習進度</h2>
          <div className="font-display text-3xl font-bold text-primary">{exp} <span className="text-base text-muted-foreground">/ {MAX} EXP</span></div>
        </div>
        <div className="relative mt-8 mb-14 mx-6">
          <div className="h-3 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-sports-orange transition-all duration-700" style={{ width: `${pct}%` }} />
          </div>
          {MILESTONES.map((m) => {
            const done = exp >= m.exp;
            return (
              <div key={m.exp} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-center" style={{ left: `${(m.exp / MAX) * 100}%` }}>
                <div className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full border-2 ${done ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground bg-background text-muted-foreground"}`}>
                  {done ? <Gift className="h-3.5 w-3.5" /> : <Lock className="h-3 w-3" />}
                </div>
                <div className="absolute left-1/2 top-9 w-20 -translate-x-1/2 text-[11px] leading-tight">
                  <div className="font-bold">{m.exp}</div>
                  <div className="hidden text-muted-foreground sm:block">{m.label}</div>
                </div>
              </div>
            );
          })}
        </div>
        {plannedCourses.length > 0 && <div className="mt-5 rounded-lg bg-primary/5 p-4"><div className="flex justify-between gap-3 text-sm"><b>專屬培訓賽季目標</b><span className="text-primary">{plannedDone}/{plannedCourses.length} 門課程</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(plannedDone / plannedCourses.length) * 100}%` }} /></div></div>}
        <p className="mt-4 text-sm text-muted-foreground">
          {exp < 1000 ? <>再 <b className="text-primary">{1000 - exp} EXP</b> 即可解鎖「履歷亮點版位」</> : "已解鎖履歷亮點版位！繼續衝刺下一個里程碑。"}
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel p-6">
          <div className="mb-4">
            <p className="text-xs font-bold tracking-widest text-primary">LEARNING TRAJECTORY</p>
            <h2 className="mt-1 text-2xl font-bold">學習軌跡與微證書進度</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              依訓練農場課程進度與完訓紀錄呈現，不以能力推估分數代替學習成果。
            </p>
          </div>
          <LearningProgress passed={passed} courseProgress={courseProgress} />
        </section>

        <section className="panel p-6" id="requests">
          <h2 className="flex items-center gap-2 text-2xl font-bold"><ShieldCheck className="text-primary" /> 數據隱私授權區</h2>
          <p className="mb-4 text-sm text-muted-foreground">企業調閱請求，由你決定是否放行。</p>
          <div className="space-y-3">
            {reqs.map((r) => (
              <div key={r.id} className="rounded-lg bg-secondary p-4">
                <p className="text-sm"><b>{r.company}</b> 希望解鎖您的詳細學習日誌與測驗秒數</p>
                <div className="mt-3 flex items-center gap-2">
                  {r.status === "pending" ? (
                    <>
                      <Button variant="ghost" className="btn-primary !py-1.5 text-sm" onClick={() => setStatus(r.id, "granted")}>同意解鎖</Button>
                      <Button variant="ghost" className="btn-ghost !py-1.5 text-sm" onClick={() => setStatus(r.id, "declined")}>婉拒</Button>
                    </>
                  ) : r.status === "granted" ? (
                    <span className="rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary">✓ 已授權</span>
                  ) : (
                    <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">已婉拒</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="panel p-6" id="offers">
        <div className="mb-4 flex items-center justify-between gap-3"><div><p className="text-xs font-bold tracking-widest text-primary">OUTCOMES</p><h2 className="text-2xl font-bold">Offer／企業通知</h2></div><span className="rounded-full bg-secondary px-3 py-1 text-xs">{evaluationResults.length} 則結果</span></div>
        {evaluationResults.length === 0 ? <p className="rounded-lg bg-secondary p-4 text-sm text-muted-foreground">完成沙盒挑戰並等待企業評估，面試邀請或職涯建議會顯示在這裡。</p> : <div className="space-y-4">{evaluationResults.map(result => {
          const role = result.pivotRole ?? result.roleTag;
          const plan = learningPlans.find(item => item.role === role && item.active);
          const pivot = result.decision === "pivot";
          return <article key={result.id} className={`rounded-xl border p-5 ${pivot ? "border-gold/50 bg-gold/5" : "border-primary/30 bg-primary/5"}`}>
            <p className="text-xs font-bold tracking-wide text-primary">{pivot ? "💡 職涯轉向建議" : "🎉 面試通知"}</p>
            {pivot ? <h3 className="mt-2 text-xl font-bold">經過沙盒實戰，企業發現您的特質在【{role}】職位能發揮更大潛力！已為您重新導航並推薦專屬課程。</h3> : <h3 className="mt-2 text-xl font-bold">恭喜！鋒線科技邀請您參與「{role}」職位面試。</h3>}
            <p className="mt-3 rounded-lg bg-background/70 p-4 text-sm"><b>企業專屬評語：</b>{result.comment}</p><p className="mt-2 text-xs text-muted-foreground">沙盒評分：{result.score}/100</p>
            {plan ? <div className="mt-4 rounded-lg border bg-background p-4"><p className="font-bold text-primary">✓ 專屬培訓計畫已啟動</p><p className="mt-2 text-sm">第二專長微課程：{plan.courseIds.map(id => courseNames[id] ?? id).join("、")}</p><p className="mt-1 text-sm">推薦企業導師：{mentorNames[plan.mentorId] ?? "企業導師"}</p><p className="mt-2 text-xs text-muted-foreground">課程已加入賽季進度追蹤（{plan.courseIds.filter(id => passed.includes(id)).length}/{plan.courseIds.length} 完成）。</p><div className="mt-3 flex gap-2"><Link className="rounded-md bg-primary px-3 py-2 text-sm font-bold text-primary-foreground" to="/athlete/farm">前往訓練農場</Link><Link className="rounded-md border px-3 py-2 text-sm font-bold" to="/athlete/mentors">查看導師</Link></div></div> : <Button className="mt-4" onClick={() => activateLearningPlan(role)}>🚀 啟動專屬培訓計畫</Button>}
          </article>;
        })}</div>}
      </section>

      <section className="panel p-6">
        <h2 className="mb-4 text-2xl font-bold">奪冠徽章櫃</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {badges.map((b) => (
            <div key={b.id} className="animate-pop flex flex-col items-center rounded-xl border bg-secondary p-4 text-center transition hover:border-primary">
              <div className="text-4xl">{b.icon}</div>
              <div className="mt-2 text-sm font-semibold">{b.name}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
