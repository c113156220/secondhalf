import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, GripVertical, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/Modal";
import { LearningProgress } from "@/components/LearningProgress";
import { COURSES } from "@/lib/courses";
import { useStore, type PipelineCandidate } from "@/lib/store";
import { ATHLETES } from "@/lib/athletes";
import { getRoleFitAnswers } from "@/lib/role-fit";
import { ANONYMOUS_IDS } from "@/lib/athletes";
import { RoleFitReport } from "@/components/RoleFitReport";

const STAGES: Array<{ id: PipelineCandidate["stage"]; label: string; color: string }> = [
  { id: "pending", label: "待評估", color: "border-slate-300" },
  { id: "reviewing", label: "評估中", color: "border-blue-400" },
  { id: "pivot", label: "建議轉向", color: "border-amber-400" },
  { id: "hired", label: "錄取", color: "border-emerald-400" },
];

export const Route = createFileRoute("/enterprise/pipeline")({
  head: () => ({
    meta: [
      { title: "招募管線｜SecondHalf 企業端" },
      { name: "description", content: "以匿名人才卡片管理評估、培訓建議與錄取階段。" },
    ],
  }),
  component: RecruitingPipeline,
});

function RecruitingPipeline() {
  const {
    pipeline,
    setPipelineStage,
    showToast,
    passed,
    courseProgress,
    pendingAnswers,
    jobRequirements,
  } = useStore();
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [pivotAthleteId, setPivotAthleteId] = useState<string | null>(null);
  const [pivotCourse, setPivotCourse] = useState("pm");
  const [pivotMessage, setPivotMessage] = useState("");

  const moveCandidate = (athleteId: string, stage: PipelineCandidate["stage"]) => {
    if (stage === "pivot") {
      setPivotAthleteId(athleteId);
      setPivotMessage(`推薦你透過指定微課程培養第二專長。我們期待陪你走好下一步。`);
      return;
    }
    setPipelineStage(athleteId, stage);
    showToast(`匿名人才已移至「${STAGES.find((item) => item.id === stage)?.label}」。`);
  };

  const sendPivotRecommendation = () => {
    if (!pivotAthleteId || !pivotMessage.trim()) return;
    setPipelineStage(pivotAthleteId, "pivot", pivotCourse, pivotMessage);
    setPivotAthleteId(null);
    showToast("培訓建議已送至平台通知中心（示範，未寄送電子郵件）。");
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="mb-2 text-xs font-bold text-sports-orange">TALENT PIPELINE</p>
        <h1 className="text-4xl font-bold">看板式招募管線</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          拖曳匿名人才卡片變更階段；移至「建議轉向」時可選擇課程並預覽培訓訊息。
        </p>
      </header>

      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm leading-6">
        前端示範資料會存在此瀏覽器，並非真正的多人
        ATS。卡片只使用匿名代號；要做到跨企業隔離與安全權限，需接上後端身分驗證及資料庫政策。
      </div>

      <div className="grid gap-4 xl:grid-cols-4">
        {STAGES.map((stage) => {
          const candidates = pipeline.filter((candidate) => candidate.stage === stage.id);
          return (
            <section
              key={stage.id}
              className={`min-h-72 rounded-xl border-t-4 ${stage.color} bg-secondary/50 p-3`}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                if (draggedId) moveCandidate(draggedId, stage.id);
                setDraggedId(null);
              }}
              aria-label={`${stage.label}人才欄`}
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <h2 className="font-bold">{stage.label}</h2>
                <span className="rounded-full bg-background px-2 py-0.5 text-xs">
                  {candidates.length}
                </span>
              </div>
              <div className="space-y-3">
                {candidates.map((candidate) => {
                  const athlete = ATHLETES.find((item) => item.id === candidate.athleteId);
                  if (!athlete) return null;
                  return (
                    <article
                      key={candidate.athleteId}
                      className="min-w-0 rounded-lg border bg-surface p-4 shadow-sm"
                      draggable
                      onDragStart={() => setDraggedId(candidate.athleteId)}
                      onDragEnd={() => setDraggedId(null)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold">
                            {ANONYMOUS_IDS[candidate.athleteId] ?? "匿名人才"}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {athlete.sport}・{athlete.position}
                          </p>
                        </div>
                        <GripVertical
                          className="h-4 w-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </div>
                      <div className="mt-3">
                        <p className="mb-2 text-xs font-bold">訓練軌跡與微證書</p>
                        <LearningProgress
                          compact
                          passed={athlete.id === "SH-012" ? passed : []}
                          courseProgress={athlete.id === "SH-012" ? courseProgress : {}}
                        />
                      </div>
                      <div className="mt-4">
                        {getRoleFitAnswers(pendingAnswers, candidate.athleteId).length === 0 ? (
                          <p className="rounded-lg bg-secondary p-3 text-xs text-muted-foreground">
                            尚未完成沙盒測驗，暫無職能適配分析。
                          </p>
                        ) : (
                          <RoleFitReport
                            compact
                            answers={getRoleFitAnswers(pendingAnswers, candidate.athleteId)}
                            requirements={jobRequirements}
                            completedCourseIds={candidate.athleteId === "SH-012" ? passed : []}
                          />
                        )}
                      </div>
                      {candidate.stage === "pivot" && candidate.pivotCourse && (
                        <p className="mt-2 rounded bg-amber-500/10 p-2 text-xs">
                          建議課程：
                          {COURSES.find((course) => course.id === candidate.pivotCourse)?.title}
                        </p>
                      )}
                      <label className="mt-3 block text-xs font-semibold">
                        更新階段
                        <select
                          className="mt-1 py-2 text-xs"
                          aria-label={`更新${ANONYMOUS_IDS[candidate.athleteId]}招募階段`}
                          value={candidate.stage}
                          onChange={(event) =>
                            moveCandidate(
                              candidate.athleteId,
                              event.target.value as PipelineCandidate["stage"],
                            )
                          }
                        >
                          {STAGES.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      {candidate.stage !== "hired" && (
                        <Button
                          className="mt-3 w-full"
                          size="sm"
                          onClick={() => {
                            setPipelineStage(candidate.athleteId, "hired");
                            showToast("模擬錄取已記錄，ESG 儀表板已同步更新。");
                          }}
                        >
                          模擬錄取
                        </Button>
                      )}
                    </article>
                  );
                })}
                {candidates.length === 0 && (
                  <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                    拖曳人才卡片至此
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <Modal open={pivotAthleteId !== null} onClose={() => setPivotAthleteId(null)}>
        <p className="text-xs font-bold tracking-widest text-primary">CAREER PIVOT</p>
        <h2 className="mt-2 text-2xl font-bold">挑選第二專長課程</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          將為 {ANONYMOUS_IDS[pivotAthleteId ?? ""] ?? "匿名人才"} 建立培訓建議，並通知平台收件匣。
        </p>
        <label className="mt-5 block text-sm font-semibold">
          推薦課程
          <select
            className="mt-2"
            value={pivotCourse}
            onChange={(event) => setPivotCourse(event.target.value)}
          >
            {COURSES.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </label>
        <label className="mt-4 block text-sm font-semibold">
          建議訊息
          <textarea
            className="mt-2 resize-y"
            rows={4}
            maxLength={500}
            value={pivotMessage}
            onChange={(event) => setPivotMessage(event.target.value)}
          />
        </label>
        <p className="mt-2 text-xs text-muted-foreground">
          示範只建立平台內通知，不會寄送電子郵件或向外部服務傳送資料。
        </p>
        <Button
          className="mt-5 w-full"
          disabled={!pivotMessage.trim()}
          onClick={sendPivotRecommendation}
        >
          <Send className="mr-2 h-4 w-4" />
          發送培訓建議
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </Modal>
    </div>
  );
}
