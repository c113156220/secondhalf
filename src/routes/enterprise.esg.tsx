import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { ArrowLeft, Download, Handshake, GraduationCap, UsersRound } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { COURSE_HOURS } from "@/lib/courses";
import { ATHLETES } from "@/lib/athletes";
import { useStore } from "@/lib/store";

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
  const { pipeline, passed, courseProgress } = useStore();
  const metrics = useMemo(() => {
    const hiredIds = pipeline
      .filter((candidate) => candidate.stage === "hired")
      .map((candidate) => candidate.athleteId);
    const totalCourseHours = passed.reduce(
      (sum, courseId) => sum + (COURSE_HOURS[courseId] ?? 0),
      0,
    );
    const pivotCandidates = pipeline.filter(
      (candidate) => candidate.stage === "pivot" && candidate.pivotCourse,
    );
    const sponsoredCommitmentHours = pivotCandidates.reduce(
      (sum, candidate) => sum + (COURSE_HOURS[candidate.pivotCourse ?? ""] ?? 0),
      0,
    );
    const inProgressHours = Object.entries(courseProgress).reduce((sum, [courseId, progress]) => {
      if (passed.includes(courseId)) return sum;
      const totalHours = COURSE_HOURS[courseId] ?? 0;
      return sum + Math.round((totalHours * progress) / 100);
    }, 0);
    return {
      hired: hiredIds.length,
      hiredShare: hiredIds.length / Math.max(1, ATHLETES.length),
      completedLearners: passed.length > 0 ? 1 : 0,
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
  }, [courseProgress, passed, pipeline]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-bold text-sports-orange">SOCIAL IMPACT · ESG</p>
          <h1 className="text-4xl font-bold">ESG 永續貢獻儀表板</h1>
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
