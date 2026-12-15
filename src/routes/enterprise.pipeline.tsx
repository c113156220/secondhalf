import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, GripVertical, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/Modal";
import { LearningProgress } from "@/components/LearningProgress";
import { COURSES } from "@/lib/courses";
import { useStore, type PipelineCandidate } from "@/lib/store";
import { ATHLETES } from "@/lib/athletes";
import { calculateRoleFit, getRoleFitAnswers } from "@/lib/role-fit";
import { RoleFitReport } from "@/components/RoleFitReport";
import { calculateJobMatch, type EnterpriseJob } from "@/lib/matching";
import { getAnonymousAthleteLabel } from "@/lib/anonymous-identity";

const STAGES: Array<{ id: PipelineCandidate["stage"]; label: string; color: string }> = [
  { id: "pending", label: "待評估", color: "border-slate-300" },
  { id: "reviewing", label: "評估中", color: "border-blue-400" },
  { id: "pivot", label: "建議轉向", color: "border-amber-400" },
  { id: "hired", label: "錄取", color: "border-emerald-400" },
];

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));
const athleteProfileComplete = (
  pendingAnswers: unknown[],
  passed: string[],
  courseProgress: Record<string, number>,
) => {
  const evidence =
    (pendingAnswers.length > 0 ? 20 : 0) +
    (passed.length > 0 ? 35 : 0) +
    (Object.keys(courseProgress).length > 0 ? 25 : 0);
  return clamp(40 + evidence);
};

const JOB_ROLE_IDS: Record<string, string> = {
  "job-executive-secretary": "secretary",
  "job-sports-marketing": "campaign-operations",
  "job-operations": "project-coordinator",
  "job-event-planning": "campaign-operations",
  "job-general-affairs": "office-manager",
  "job-document-manager": "document-controller",
};

function getRequirementsForJob(job: EnterpriseJob) {
  const roleId = JOB_ROLE_IDS[job.id] ?? "admin-assistant";
  const familyId =
    ["project-coordinator", "marketing-planner", "partnership-executive", "campaign-operations"].includes(
      roleId,
    )
      ? "marketing-project"
      : "administration";
  return {
    familyId,
    roleId,
    weights: {
      動態協調應變: job.weights.dynamic,
      資訊敏感與向上對齊: job.weights.information,
      流程規範與細緻度: job.weights.process,
      自主推進與跨部門溝通: job.weights.initiative,
    },
    pressure: { scheduleChanges: true, confidentiality: true, limitedResources: false },
  } as const;
}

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
    pendingAnswers,
    sandboxHistory,
    jobRequirements,
    enterpriseJobs,
    demoAthleteStates,
    matchRecords,
    inviteAthleteToJob,
    updateMatchStatus,
  } = useStore();
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [pivotAthleteId, setPivotAthleteId] = useState<string | null>(null);
  const [pivotCourse, setPivotCourse] = useState("pm");
  const [pivotMessage, setPivotMessage] = useState("");
  const defaultJob = enterpriseJobs[0];
  const [selectedJobId, setSelectedJobId] = useState(defaultJob?.id ?? "");
  if (!defaultJob) throw new Error("No demo jobs are configured for this enterprise account.");
  const selectedJob = enterpriseJobs.find((job) => job.id === selectedJobId) ?? defaultJob;
  const selectedRequirements = getRequirementsForJob(selectedJob);
  const candidateScores = ATHLETES.map((athlete) => {
    const athleteState = demoAthleteStates[athlete.id];
    const latestHistory = [...sandboxHistory]
      .filter((entry) => entry.athleteId === athlete.id)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
    const roleFit =
      latestHistory?.requirements.familyId === selectedRequirements.familyId
        ? latestHistory.analysis
        : calculateRoleFit([], selectedRequirements, athleteState?.passed ?? [], athlete.id);
    const roleShare =
      roleFit.roles.find((role) => role.id === JOB_ROLE_IDS[selectedJob.id])?.percentage ??
      roleFit.roles[0]?.percentage ??
      50;
    const result = calculateJobMatch(selectedJob, {
      athleteId: athlete.id,
      sandboxRoleShare: roleShare,
      behaviorScores: {
        dynamic: clamp(roleFit.behavior["動態協調應變"] * 100),
        information: clamp(roleFit.behavior["資訊敏感與向上對齊"] * 100),
        process: clamp(roleFit.behavior["流程規範與細緻度"] * 100),
        initiative: clamp(roleFit.behavior["自主推進與跨部門溝通"] * 100),
      },
      passedCourseIds:
        athleteState?.passed ?? [],
      courseProgress: athleteState?.courseProgress ?? {},
      resumeProfileComplete:
        athleteProfileComplete(
          athleteState?.pendingAnswers ?? [],
          athleteState?.passed ?? [],
          athleteState?.courseProgress ?? {},
        ),
    });
    return { athlete, result };
  }).sort((a, b) => b.result.score - a.result.score);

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
    setPipelineStage(pivotAthleteId, "pivot", pivotCourse, pivotMessage.trim());
    setPivotAthleteId(null);
    showToast("培訓建議已送至平台通知中心（示範，未寄送電子郵件）。");
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="mb-2 text-xs font-bold text-sports-orange">TALENT PIPELINE</p>
        <h1 className="page-title text-4xl font-bold">看板式招募管線</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          拖曳匿名人才卡片變更階段；移至「建議轉向」時可選擇課程並預覽培訓訊息。
        </p>
      </header>

      <section className="panel p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-widest text-primary">
              JOB SMART RECOMMENDATION
            </p>
            <h2 className="mt-1 text-xl font-bold">職缺智能推薦人選</h2>
          </div>
          <label className="text-xs font-bold">
            選擇職缺
            <select
              className="mt-1 min-w-64"
              value={selectedJobId}
              onChange={(event) => setSelectedJobId(event.target.value)}
            >
              {enterpriseJobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title}・{job.company}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-4 grid gap-3 lg:grid-cols-2 xl:grid-cols-4">
          {candidateScores.map(({ athlete, result }) => {
            const record = matchRecords.find(
              (item) => item.athleteId === athlete.id && item.jobId === selectedJob.id,
            );
            return (
              <article key={athlete.id} className="rounded-lg border bg-secondary/40 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold">{getAnonymousAthleteLabel(athlete.id)}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {athlete.sport}・{athlete.position}
                    </p>
                  </div>
                  <span className="rounded-lg bg-primary px-2 py-1 text-sm font-bold text-primary-foreground">
                    {result.score}%
                  </span>
                </div>
                <div className="mt-3 space-y-1">
                  {result.reasons.map((reason) => (
                    <p key={reason} className="text-xs text-primary">
                      ✓ {reason}
                    </p>
                  ))}
                </div>
                {record ? (
                  <div className="mt-4 space-y-2">
                    <span className="block rounded-full bg-primary/10 px-3 py-1 text-center text-xs font-bold text-primary">
                      目前：{record.status}
                    </span>
                    <select
                      className="text-xs"
                      aria-label={`更新${getAnonymousAthleteLabel(athlete.id)}媒合狀態`}
                      value={record.status}
                      onChange={(event) => {
                        updateMatchStatus(
                          record.id,
                          event.target.value as never,
                          `企業於招募管線更新為「${event.target.value}」`,
                        );
                        showToast(
                          `已更新 ${getAnonymousAthleteLabel(athlete.id)} 的媒合進度：${event.target.value}`,
                        );
                      }}
                    >
                      {[
                        "職缺推薦",
                        "已應徵",
                        "評估中",
                        "面試中",
                        "已錄取",
                        "已到職",
                        "建議轉向",
                      ].map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <Button
                    className="mt-4 w-full"
                    size="sm"
                    onClick={() => {
                      inviteAthleteToJob(athlete.id, selectedJob, result.score, result.reasons);
                      showToast(
                        `已建立媒合紀錄並邀請 ${getAnonymousAthleteLabel(athlete.id)} 面試「${selectedJob.title}」`,
                      );
                    }}
                  >
                    發送面試邀請
                  </Button>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section className="panel p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-widest text-primary">MATCH TRACKING</p>
            <h2 className="mt-1 text-xl font-bold">媒合追蹤清單</h2>
          </div>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs">
            {matchRecords.length} 筆案件
          </span>
        </div>
        {matchRecords.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed p-5 text-center text-sm text-muted-foreground">
            尚未建立媒合案件。運動員送出職缺申請或企業發送面試邀請後，案件會顯示於此。
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="py-3 pr-4">案件編號</th>
                  <th className="pr-4">匿名運動員</th>
                  <th className="pr-4">職缺／企業</th>
                  <th className="pr-4">授權範圍</th>
                  <th>目前狀態</th>
                </tr>
              </thead>
              <tbody>
                {matchRecords.map((record) => (
                  <tr key={record.id} className="border-b align-top">
                    <td className="py-3 pr-4 font-mono text-xs">{record.id.slice(0, 8)}</td>
                    <td className="pr-4 font-bold">
                      {getAnonymousAthleteLabel(record.athleteId) ?? record.athleteId}
                    </td>
                    <td className="pr-4">
                      <p className="font-semibold">{record.jobTitle}</p>
                      <p className="text-xs text-muted-foreground">{record.company}</p>
                    </td>
                    <td className="pr-4">
                      <div className="flex flex-wrap gap-1">
                        {record.authorization?.profile && (
                          <span className="rounded-full bg-secondary px-2 py-1 text-[10px]">
                            履歷
                          </span>
                        )}
                        {record.authorization?.sandbox && (
                          <span className="rounded-full bg-secondary px-2 py-1 text-[10px]">
                            沙盒
                          </span>
                        )}
                        {record.authorization?.courses && (
                          <span className="rounded-full bg-secondary px-2 py-1 text-[10px]">
                            課程
                          </span>
                        )}
                        {!record.authorization && (
                          <span className="text-[10px] text-muted-foreground">未指定</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-bold text-primary">
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm leading-6">
        前端示範資料會存在此瀏覽器，並非真正的多人
        ATS。卡片只使用匿名代號；要做到跨企業隔離與安全權限，需接上後端身分驗證及資料庫政策。
      </div>

      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-4">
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
                  const latestHistory = [...sandboxHistory]
                    .filter((entry) => entry.athleteId === candidate.athleteId)
                    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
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
                            {getAnonymousAthleteLabel(candidate.athleteId)}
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
                          passed={demoAthleteStates[athlete.id]?.passed ?? []}
                          courseProgress={demoAthleteStates[athlete.id]?.courseProgress ?? {}}
                        />
                      </div>
                      <div className="mt-4">
                        <RoleFitReport
                          compact
                          answers={
                            latestHistory?.answers ??
                            getRoleFitAnswers(pendingAnswers, candidate.athleteId)
                          }
                          requirements={latestHistory?.requirements ?? jobRequirements}
                          completedCourseIds={demoAthleteStates[athlete.id]?.passed ?? []}
                          sampleAthleteId={candidate.athleteId}
                          resultOverride={latestHistory?.analysis}
                        />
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
                          aria-label={`更新${getAnonymousAthleteLabel(candidate.athleteId)}招募階段`}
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
          將為 {getAnonymousAthleteLabel(pivotAthleteId ?? "")} 建立培訓建議，並通知平台收件匣。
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
