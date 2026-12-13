import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Download, Printer } from "lucide-react";
import { LearningProgress } from "@/components/LearningProgress";
import { Button } from "@/components/ui/button";
import { COURSE_HOURS, COURSES } from "@/lib/courses";
import { AGE_GROUP_LABELS, STATUS_LABELS } from "@/lib/athletes";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/athlete/resume")({
  head: () => ({
    meta: [
      { title: "職涯履歷｜SecondHalf" },
      { name: "description", content: "依運動背景與訓練農場學習紀錄整理個人商業履歷。" },
    ],
  }),
  component: AthleteResume,
});

function AthleteResume() {
  const { athleteProfile, passed, exp, pendingAnswers, courseProgress, resumeDetails, setResumeDetails } = useStore();
  const completedCourses = passed.map(
    (courseId) => COURSES.find((course) => course.id === courseId)?.title ?? courseId,
  );
  const challengeCount = new Set(pendingAnswers.map((answer) => answer.testId || answer.scenarioId))
    .size;
  const sport = athleteProfile?.sport ?? "運動";
  const position = athleteProfile?.position ?? "隊員";
  const leadershipYears = athleteProfile?.leadershipYears ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button asChild variant="ghost" className="btn-ghost">
          <Link to="/athlete">
            <ArrowLeft className="mr-2 h-4 w-4" />
            返回戰績中心
          </Link>
        </Button>
        <Button onClick={() => window.print()}>
          <Download className="mr-2 h-4 w-4" />
          匯出 PDF／列印
        </Button>
      </div>

      <article
        id="athlete-resume"
        className="panel overflow-hidden print:border-0 print:shadow-none"
      >
        <header className="bg-slate-950 p-8 text-white md:p-10">
          <p className="text-xs font-bold tracking-[0.2em] text-blue-300">
            CAREER PROFILE · ATHLETE TO PROFESSIONAL
          </p>
          <h1 className="mt-4 text-4xl font-bold md:text-5xl">{athleteProfile?.nickname || "王小明"}</h1>
          <p className="mt-2 text-lg text-slate-200">
            {sport}・{position}｜第二職涯發展中
          </p>
          {(athleteProfile?.status || athleteProfile?.ageGroup) && (
            <p className="mt-2 text-sm text-slate-300">
              {athleteProfile?.status ? STATUS_LABELS[athleteProfile.status] : ""}
              {athleteProfile?.status && athleteProfile?.ageGroup ? "・" : ""}
              {athleteProfile?.ageGroup ? AGE_GROUP_LABELS[athleteProfile.ageGroup] : ""}
            </p>
          )}
          <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-300">
            {sport}選手，累積 {athleteProfile?.years ?? 0} 年競技訓練經歷。持續透過訓練農場課程與職涯沙盒挑戰探索第二職涯方向。
          </p>
        </header>

        <div className="grid gap-8 p-6 md:grid-cols-[1.3fr_0.7fr] md:p-10">
          <div className="space-y-8">
            <section>
              <h2 className="border-b pb-2 text-xl font-bold">競技經驗的商業轉譯</h2>
              <ul className="mt-4 space-y-3 text-sm leading-7 text-muted-foreground">
                <li>
                  • {sport}・{position}：登錄 {athleteProfile?.years ?? 0} 年競技訓練經歷。
                </li>
                {leadershipYears > 0 && (
                  <li>
                    • 年資：自填 {leadershipYears} 年。
                  </li>
                )}
                {challengeCount > 0 && (
                  <li>
                    • 職能實戰：完成 {challengeCount}{" "}
                    項職涯沙盒挑戰，練習在資訊不完整時分析情境並提出可執行方案。
                  </li>
                )}
                {completedCourses.length > 0 && (
                  <li>
                    • 專業進修：完成 {completedCourses.length} 門訓練農場課程並取得微證書。
                  </li>
                )}
              </ul>
            </section>

            <section>
              <h2 className="border-b pb-2 text-xl font-bold">個人經歷</h2>
              <p className="mt-3 text-xs text-muted-foreground print:hidden">
                可自行填寫學歷、經歷與證照，內容只存在這個瀏覽器，匯出履歷時會一併列印。
              </p>
              {(
                [
                  ["education", "學歷", "例如：○○大學 體育學系（2022–2026）", 300],
                  ["experience", "工作或社團經歷", "例如：校隊隊長、社團活動負責人、實習或打工經驗", 600],
                  ["certificates", "證照與專長", "例如：教練證、急救證照、語言檢定", 300],
                ] as const
              ).map(([key, label, placeholder, max]) => (
                <div key={key} className={`mt-4 ${resumeDetails[key] ? "" : "print:hidden"}`}>
                  <label className="text-sm font-semibold" htmlFor={`resume-${key}`}>{label}</label>
                  <textarea
                    id={`resume-${key}`}
                    className="mt-2 w-full print:hidden"
                    rows={3}
                    maxLength={max}
                    placeholder={placeholder}
                    value={resumeDetails[key]}
                    onChange={(event) => setResumeDetails({ ...resumeDetails, [key]: event.target.value })}
                  />
                  <p className="mt-2 hidden whitespace-pre-line text-sm leading-7 text-muted-foreground print:block">
                    {resumeDetails[key]}
                  </p>
                </div>
              ))}
            </section>

            <section>
              <h2 className="border-b pb-2 text-xl font-bold">學習軌跡與微證書進度</h2>
              <div className="mt-4">
                <LearningProgress passed={passed} courseProgress={courseProgress} />
              </div>
            </section>
          </div>

          <aside className="space-y-8">
            <section className="rounded-xl bg-accent/60 p-5">
              <p className="text-xs font-bold tracking-widest text-primary">GROWTH RECORD</p>
              <p className="mt-2 font-display text-3xl font-bold">{exp} EXP</p>
              <p className="mt-1 text-sm text-muted-foreground">累積職涯養成經驗值</p>
              <p className="mt-4 text-sm">
                {completedCourses.length} 門課程完訓 ·{" "}
                {passed.reduce((total, id) => total + (COURSE_HOURS[id] ?? 0), 0)} 認列時數
              </p>
            </section>
          </aside>
        </div>
        <footer className="border-t px-6 py-4 text-xs leading-5 text-muted-foreground md:px-10">
          本履歷由平台依你登錄的背景與訓練農場紀錄整理，運動背景為自填資料。認列時數依課程總時數與已完成單元比例換算，不代表實際觀看時長。請於匯出前檢視內容；列印視窗可選擇「另存為 PDF」。
          <span className="hidden print:inline">
            <Printer className="ml-1 inline h-3 w-3" /> SecondHalf Athlete Career Profile
          </span>
        </footer>
      </article>
    </div>
  );
}
