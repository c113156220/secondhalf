import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { ArrowLeft, Download, Handshake, GraduationCap, UsersRound } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { COURSE_HOURS } from "@/lib/courses";
import { ATHLETES } from "@/lib/athletes";
import { useStore } from "@/lib/store";
import { getAnonymousAthleteLabel } from "@/lib/anonymous-identity";

export const Route = createFileRoute("/enterprise/esg")({
  head: () => ({
    meta: [
      { title: "ESG 社會影響｜SecondHalf 企業端" },
      { name: "description", content: "查看企業支持運動員培訓與就業的示範社會影響指標。" },
    ],
  }),
  component: EsgDashboard,
});

function EsgDashboard() {
  const { pipeline, matchRecords, demoAthleteStates } = useStore();
  const metrics = useMemo(() => {
    const athleteStates = pipeline
      .map((candidate) => demoAthleteStates[candidate.athleteId])
      .filter((state) => state !== undefined);
    const hiredIds = pipeline
      .filter((candidate) => candidate.stage === "hired")
      .map((candidate) => candidate.athleteId);
    const totalCourseHours = athleteStates.reduce(
      (sum, state) =>
        sum +
        state.passed.reduce(
          (hours, courseId) => hours + (COURSE_HOURS[courseId] ?? 0),
          0,
        ),
      0,
    );
    const pivotCandidates = pipeline.filter(
      (candidate) => candidate.stage === "pivot" && candidate.pivotCourse,
    );
    const sponsoredCommitmentHours = pivotCandidates.reduce(
      (sum, candidate) => sum + (COURSE_HOURS[candidate.pivotCourse ?? ""] ?? 0),
      0,
    );
    const inProgressHours = athleteStates.reduce(
      (sum, state) =>
        sum +
        Object.entries(state.courseProgress).reduce((hours, [courseId, progress]) => {
          if (state.passed.includes(courseId)) return hours;
          const totalHours = COURSE_HOURS[courseId] ?? 0;
          return hours + Math.round((totalHours * progress) / 100);
        }, 0),
      0,
    );
    const recommendedCount = matchRecords.length;
    const appliedCount = matchRecords.filter((record) => ["已應徵", "評估中", "面試中", "已錄取", "已到職"].includes(record.status)).length;
    const interviewCount = matchRecords.filter((record) => ["面試中", "已錄取", "已到職"].includes(record.status)).length;
    const admittedCount = matchRecords.filter((record) => ["已錄取", "已到職"].includes(record.status)).length;
    const onboardCount = matchRecords.filter((record) => record.status === "已到職").length;
    const applicationRate = recommendedCount ? Math.round((appliedCount / recommendedCount) * 100) : 0;
    const onboardRate = admittedCount ? Math.round((onboardCount / admittedCount) * 100) : 0;
    return {
      hired: hiredIds.length,
      recommendedCount,
      appliedCount,
      applicationRate,
      interviewCount,
      admittedCount,
      onboardCount,
      onboardRate,
      hiredShare: hiredIds.length / Math.max(1, ATHLETES.length),
      completedLearners: new Set(
        pipeline
          .filter((candidate) => (demoAthleteStates[candidate.athleteId]?.passed.length ?? 0) > 0)
          .map((candidate) => candidate.athleteId),
      ).size,
      completedHours: totalCourseHours,
      commitmentHours: sponsoredCommitmentHours,
      inProgressHours,
      supportedHours: totalCourseHours + inProgressHours,
      funnel: [
        {
          stage: "待評估",
          value: pipeline.filter((candidate) => candidate.stage === "pending").length,
        },
        {
          stage: "評估中",
          value: pipeline.filter((candidate) => candidate.stage === "reviewing").length,
        },
        { stage: "培訓轉向", value: pivotCandidates.length },
        { stage: "錄取", value: hiredIds.length },
      ],
    };
  }, [demoAthleteStates, pipeline, matchRecords]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-bold text-sports-orange">SOCIAL IMPACT · ESG</p>
          <h1 className="page-title text-4xl font-bold">ESG 永續貢獻儀表板</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            支持運動員第二職涯與技能培訓的示範統計。
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <Button asChild variant="outline">
            <Link to="/enterprise">
              <ArrowLeft className="mr-2 h-4 w-4" />
              回人才探索
            </Link>
          </Button>
          <Button onClick={() => window.print()}>
            <Download className="mr-2 h-4 w-4" />
            列印／匯出 PDF
          </Button>
        </div>
      </header>

      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm leading-6">
        示範儀表板依瀏覽器內的模擬招募及課程紀錄計算，不代表已核實的企業 ESG
        揭露或法規符合性。正式申報需串接可稽核的企業與課程資料。
        招募管線中的「模擬錄取」與培訓建議會即時反映在下方 S 指標。
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          icon={<UsersRound />}
          label="模擬錄取運動員"
          value={`${metrics.hired} 位`}
          note={`人才池錄取比例 ${Math.round(metrics.hiredShare * 100)}%`}
        />
        <Metric
          icon={<GraduationCap />}
          label="已完成課程學員"
          value={`${metrics.completedLearners} 位`}
          note="依示範平台完訓紀錄統計"
        />
        <Metric
          icon={<Handshake />}
          label="企業培訓承諾時數"
          value={`${metrics.commitmentHours} 小時`}
          note="已提供職涯轉向建議的課程時數"
        />
        <Metric
          icon={<GraduationCap />}
          label="實際學習時數"
          value={`${metrics.supportedHours} 小時`}
          note={`${metrics.completedHours} 已完訓・${metrics.inProgressHours} 學習中`}
        />
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Metric icon={<Handshake />} label="總推薦媒合數" value={`${metrics.recommendedCount} 件`} note="系統推薦或企業邀請建立的案件" />
        <Metric icon={<UsersRound />} label="應徵轉化率" value={`${metrics.applicationRate}%`} note={`${metrics.appliedCount} 件已應徵案件`} />
        <Metric icon={<GraduationCap />} label="進入面試人數" value={`${metrics.interviewCount} 人`} note="目前或曾進入面試階段" />
        <Metric icon={<Handshake />} label="正式錄取人數" value={`${metrics.admittedCount} 人`} note="已錄取與已到職合計" />
        <Metric icon={<UsersRound />} label="實際到職人數" value={`${metrics.onboardCount} 人`} note="完整生命週期已到職" />
        <Metric icon={<GraduationCap />} label="到職率" value={`${metrics.onboardRate}%`} note="已到職／已錄取人數" />
      </section>

      <section className="panel p-5 md:p-7">
        <h2 className="text-xl font-bold">媒合與就業結果明細</h2>
        <p className="mt-1 text-sm text-muted-foreground">案件編號、匿名運動員代號、職缺、企業與最新階段。</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b text-xs text-muted-foreground"><th className="py-3 pr-4">案件編號</th><th className="pr-4">匿名代號</th><th className="pr-4">職缺</th><th className="pr-4">企業</th><th>最新階段</th></tr></thead>
            <tbody>{matchRecords.length === 0 ? (
              <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">尚未建立媒合案件</td></tr>
            ) : matchRecords.map((record) => (
              <tr key={record.id} className="border-b"><td className="py-3 pr-4 font-mono text-xs">{record.id.slice(0, 8)}</td><td className="pr-4 font-semibold">{getAnonymousAthleteLabel(record.athleteId)}</td><td className="pr-4">{record.jobTitle}</td><td className="pr-4">{record.company}</td><td><span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-bold text-primary">{record.status}</span></td></tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      <section className="panel p-5 md:p-7">
        <h2 className="text-2xl font-bold">人才支持歷程</h2>
        <p className="mt-1 text-sm text-muted-foreground">從匿名人才評估，到培訓支持及就業成果。</p>
        <div className="mt-5 h-72" role="img" aria-label="各招募管線階段的人才人數">
          <ResponsiveContainer>
            <BarChart data={metrics.funnel} margin={{ top: 12, right: 12, bottom: 4, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="stage" tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              />
              <Tooltip />
              <Bar dataKey="value" name="人才人數" fill="var(--primary)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="panel p-5 md:p-7">
        <h2 className="text-xl font-bold">社會影響說明（S）</h2>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">
          企業透過匿名能力評估、職涯建議、課程資源及轉職機會，支持運動員在競技生涯外建立可延續的職能與工作選擇。
          本頁數值僅供產品流程展示，尚未連結《運動產業發展條例》申報欄位或外部稽核資料。
        </p>
        <div className="mt-5 flex flex-wrap gap-3 print:hidden">
          <Button asChild variant="outline">
            <Link to="/enterprise/pipeline">管理招募管線</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/enterprise/requests">查看資料授權紀錄</Link>
          </Button>
        </div>
      </section>
      <footer className="text-xs text-muted-foreground">
        SecondHalf · ESG Social Impact Demo · 非正式法遵或財務揭露資料
      </footer>
    </div>
  );
}

function Metric({
  icon,
  label,
  value,
  note,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  note: string;
}) {
  return (
    <article className="panel p-5">
      <div className="flex items-center gap-2 text-primary">
        {icon}
        <p className="text-sm font-semibold text-muted-foreground">{label}</p>
      </div>
      <p className="mt-4 font-display text-3xl font-bold">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </article>
  );
}
