import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Award, Download, Pencil, Plus, Printer, Trash2 } from "lucide-react";
import { LearningProgress } from "@/components/LearningProgress";
import { Button } from "@/components/ui/button";
import { COURSE_HOURS, COURSES } from "@/lib/courses";
import { useStore, type ResumeExperience, type ProfessionalCredential } from "@/lib/store";
import { RoleFitReport } from "@/components/RoleFitReport";
import { getRoleFitAnswers } from "@/lib/role-fit";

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
  const {
    athleteProfile,
    passed,
    exp,
    pendingAnswers,
    courseProgress,
    resumeExperiences,
    professionalCredentials,
    setAthleteProfile,
    saveResumeExperience,
    deleteResumeExperience,
    saveProfessionalCredential,
    deleteProfessionalCredential,
    showToast,
    jobRequirements,
    activeAthleteId,
    activeDemoAccount,
  } = useStore();
  const athleteId = activeAthleteId ?? "SH-012";
  const [profileDraft, setProfileDraft] = useState({
    sport: athleteProfile?.sport ?? "籃球",
    position: athleteProfile?.position ?? "控球後衛",
    years: athleteProfile?.years ?? 0,
    leadershipYears: athleteProfile?.leadershipYears ?? 0,
    highestLevel: athleteProfile?.highestLevel ?? "",
    bio: athleteProfile?.bio ?? "",
  });
  const dimensions = [
    "動態協調應變",
    "資訊敏感與向上對齊",
    "流程規範與細緻度",
    "自主推進與跨部門溝通",
    "專案排程與進度追蹤",
    "會議紀要與資料整理",
    "數據分析與報表製作",
    "活動執行與跨部門協作",
  ] as const;
  const emptyExperience: ResumeExperience = { id: "", name: "", role: "", period: "", action: "", result: "", dimensions: [] };
  const [experienceDraft, setExperienceDraft] = useState<ResumeExperience>(emptyExperience);
  const [editingExperienceId, setEditingExperienceId] = useState<string | null>(null);
  const emptyCredential: ProfessionalCredential = { id: "", name: "", issuer: "", obtainedAt: "", credentialUrl: "" };
  const [credentialDraft, setCredentialDraft] = useState<ProfessionalCredential>(emptyCredential);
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

      <section className="panel p-6" id="resume-edit">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-widest text-primary">PERSONAL BACKGROUND</p>
            <h2 className="mt-1 text-2xl font-bold">運動專項與基本背景</h2>
          </div>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">匿名代號 {athleteId}</span>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-semibold">運動專項<input className="mt-2" value={profileDraft.sport} onChange={(event) => setProfileDraft({ ...profileDraft, sport: event.target.value })} /></label>
          <label className="text-sm font-semibold">主司位置／項目<input className="mt-2" value={profileDraft.position} onChange={(event) => setProfileDraft({ ...profileDraft, position: event.target.value })} /></label>
          <label className="text-sm font-semibold">運動年資<input className="mt-2" type="number" min="0" max="60" value={profileDraft.years} onChange={(event) => setProfileDraft({ ...profileDraft, years: Number(event.target.value) })} /></label>
          <label className="text-sm font-semibold">領導／幹部年資<input className="mt-2" type="number" min="0" max="60" value={profileDraft.leadershipYears} onChange={(event) => setProfileDraft({ ...profileDraft, leadershipYears: Number(event.target.value) })} /></label>
          <label className="text-sm font-semibold md:col-span-2">最高層級／代表經歷<input className="mt-2" placeholder="例如：全國大專盃、校隊隊長、國家級賽事" value={profileDraft.highestLevel} onChange={(event) => setProfileDraft({ ...profileDraft, highestLevel: event.target.value })} /></label>
          <label className="text-sm font-semibold md:col-span-2">簡短自我介紹<textarea className="mt-2" rows={3} maxLength={300} placeholder="可選填；企業端仍需取得授權後才可查看" value={profileDraft.bio} onChange={(event) => setProfileDraft({ ...profileDraft, bio: event.target.value })} /></label>
        </div>
        <Button className="mt-4" onClick={() => {
          if (!profileDraft.sport.trim() || !profileDraft.position.trim() || profileDraft.leadershipYears > profileDraft.years) {
            showToast("請填寫運動專項與位置，且領導年資不得大於運動年資。");
            return;
          }
          setAthleteProfile(profileDraft);
          showToast("運動背景與基本資料已保存。");
        }}>保存基本背景</Button>
      </section>

      <section className="panel p-6">
        <div className="mb-5 flex items-center justify-between gap-3"><div><p className="text-xs font-bold tracking-widest text-primary">TRANSFERABLE EXPERIENCE</p><h2 className="mt-1 text-2xl font-bold">可轉移實戰經歷</h2></div><span className="text-xs text-muted-foreground">{resumeExperiences.length} 筆經歷</span></div>
        <div className="grid gap-4 rounded-xl border bg-secondary/40 p-4 md:grid-cols-2">
          <label className="text-sm font-semibold">經歷名稱<input className="mt-2" placeholder="校隊／社團幹部、比賽籌備、工讀實習" value={experienceDraft.name} onChange={(event) => setExperienceDraft({ ...experienceDraft, name: event.target.value })} /></label>
          <label className="text-sm font-semibold">擔任角色／單位<input className="mt-2" value={experienceDraft.role} onChange={(event) => setExperienceDraft({ ...experienceDraft, role: event.target.value })} /></label>
          <label className="text-sm font-semibold">期間<input className="mt-2" placeholder="2024/09–2025/06" value={experienceDraft.period} onChange={(event) => setExperienceDraft({ ...experienceDraft, period: event.target.value })} /></label>
          <label className="text-sm font-semibold">行動與成果說明<textarea className="mt-2" rows={3} value={experienceDraft.action} onChange={(event) => setExperienceDraft({ ...experienceDraft, action: event.target.value })} /></label>
          <label className="text-sm font-semibold md:col-span-2">可量化成果<textarea className="mt-2" rows={2} placeholder="例如：縮短報名流程、帶領 12 人、節省 20 小時" value={experienceDraft.result} onChange={(event) => setExperienceDraft({ ...experienceDraft, result: event.target.value })} /></label>
          <fieldset className="w-full min-w-0 md:col-span-2"><legend className="mb-2 text-sm font-bold">能力標籤</legend><div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">{dimensions.map((dimension) => <label key={dimension} className="grid h-12 w-full grid-cols-[18px_minmax(0,1fr)] items-center gap-2 overflow-hidden rounded-md border bg-background px-3 py-2 text-left"><input type="checkbox" className="h-4 w-4 shrink-0" checked={experienceDraft.dimensions.includes(dimension)} onChange={(event) => setExperienceDraft({ ...experienceDraft, dimensions: event.target.checked ? [...experienceDraft.dimensions, dimension] : experienceDraft.dimensions.filter((item) => item !== dimension) })} /><span className="block min-w-0 whitespace-normal break-keep text-sm font-semibold leading-5 text-foreground">{dimension}</span></label>)}</div></fieldset>
          <div className="flex gap-2 md:col-span-2"><Button onClick={() => {
            if (!experienceDraft.name.trim() || !experienceDraft.role.trim() || !experienceDraft.period.trim() || !experienceDraft.action.trim() || !experienceDraft.result.trim()) { showToast("請完整填寫經歷名稱、角色、期間、行動與成果。"); return; }
            saveResumeExperience({ ...experienceDraft, id: editingExperienceId ?? crypto.randomUUID() });
            setExperienceDraft(emptyExperience); setEditingExperienceId(null); showToast(editingExperienceId ? "實戰經歷已更新。" : "實戰經歷已新增。");
          }}>{editingExperienceId ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}{editingExperienceId ? "保存修改" : "新增經歷"}</Button>{editingExperienceId && <Button variant="outline" onClick={() => { setExperienceDraft(emptyExperience); setEditingExperienceId(null); }}>取消編輯</Button>}</div>
        </div>
        {resumeExperiences.length === 0 ? <p className="mt-4 rounded-lg border border-dashed p-5 text-center text-sm text-muted-foreground">尚未新增實戰經歷。可從校隊、社團、賽事籌備或工讀實習開始。</p> : <div className="mt-4 grid gap-3 md:grid-cols-2">{resumeExperiences.map((experience) => <article key={experience.id} className="rounded-xl border p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="font-bold">{experience.name}</h3><p className="text-xs text-muted-foreground">{experience.role}｜{experience.period}</p></div><div className="flex gap-1"><Button variant="ghost" size="icon" aria-label="編輯經歷" onClick={() => { setExperienceDraft(experience); setEditingExperienceId(experience.id); }}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" aria-label="刪除經歷" onClick={() => { deleteResumeExperience(experience.id); showToast("實戰經歷已刪除。"); }}><Trash2 className="h-4 w-4" /></Button></div></div><p className="mt-3 text-sm">{experience.action}</p><p className="mt-2 text-sm font-semibold text-primary">成果：{experience.result}</p><div className="mt-3 flex flex-wrap gap-1">{experience.dimensions.map((dimension) => <span key={dimension} className="rounded-full bg-secondary px-2 py-1 text-[10px]">{dimension}</span>)}</div></article>)}</div>}
      </section>

      <section className="panel p-6">
        <div className="mb-4 flex items-center gap-2"><Award className="h-5 w-5 text-primary" /><h2 className="text-xl font-bold">專業證照／獎狀</h2></div>
        <div className="grid gap-3 rounded-xl border bg-secondary/40 p-4 md:grid-cols-3"><label className="text-sm font-semibold">證照／獎狀名稱<input className="mt-2" value={credentialDraft.name} onChange={(event) => setCredentialDraft({ ...credentialDraft, name: event.target.value })} /></label><label className="text-sm font-semibold">頒發機構<input className="mt-2" value={credentialDraft.issuer} onChange={(event) => setCredentialDraft({ ...credentialDraft, issuer: event.target.value })} /></label><label className="text-sm font-semibold">取得日期<input className="mt-2" type="date" value={credentialDraft.obtainedAt} onChange={(event) => setCredentialDraft({ ...credentialDraft, obtainedAt: event.target.value })} /></label><Button className="md:col-span-3" onClick={() => { if (!credentialDraft.name.trim() || !credentialDraft.issuer.trim() || !credentialDraft.obtainedAt) { showToast("請完整填寫證照名稱、頒發機構與取得日期。"); return; } saveProfessionalCredential({ ...credentialDraft, id: credentialDraft.id || crypto.randomUUID() }); setCredentialDraft(emptyCredential); showToast("專業證照／獎狀已保存。"); }}><Plus className="mr-2 h-4 w-4" />新增證照／獎狀</Button></div>
        {professionalCredentials.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">尚未新增專業證照或獎狀。</p> : <div className="mt-4 space-y-2">{professionalCredentials.map((credential) => <div key={credential.id} className="flex items-center justify-between rounded-lg border p-3"><div><p className="text-sm font-bold">{credential.name}</p><p className="text-xs text-muted-foreground">{credential.issuer}｜{credential.obtainedAt}</p></div><Button variant="ghost" size="icon" aria-label="刪除證照" onClick={() => { deleteProfessionalCredential(credential.id); showToast("證照／獎狀已刪除。"); }}><Trash2 className="h-4 w-4" /></Button></div>)}</div>}
      </section>

      <article
        id="athlete-resume"
        className="panel overflow-hidden print:border-0 print:shadow-none"
      >
        <header className="bg-slate-950 p-8 text-white md:p-10">
          <p className="text-xs font-bold tracking-[0.2em] text-blue-300">
            CAREER PROFILE · ATHLETE TO PROFESSIONAL
          </p>
          <h1 className="mt-4 text-4xl font-bold md:text-5xl">{athleteId}</h1>
          <p className="mt-2 text-lg text-slate-200">
            {sport}・{position}・{activeDemoAccount.subtitle.split("・").at(-1)}｜第二職涯發展中
          </p>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-300">
            {sport}選手，累積 {athleteProfile?.years ?? 0} 年競技訓練經歷。持續透過訓練農場課程與職涯沙盒挑戰探索第二職涯方向。
          </p>
          {athleteProfile?.highestLevel && <p className="mt-3 text-sm text-slate-200">最高層級／代表經歷：{athleteProfile.highestLevel}</p>}
          {athleteProfile?.bio && <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">{athleteProfile.bio}</p>}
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

            {resumeExperiences.length > 0 && (
              <section>
                <h2 className="border-b pb-2 text-xl font-bold">可轉移實戰經歷</h2>
                <div className="mt-4 space-y-3">
                  {resumeExperiences.map((experience) => (
                    <article key={experience.id} className="rounded-lg border p-4">
                      <p className="font-bold">{experience.name}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{experience.role}｜{experience.period}</p>
                      <p className="mt-2 text-sm">{experience.action}</p>
                      <p className="mt-2 text-sm font-semibold text-primary">成果：{experience.result}</p>
                    </article>
                  ))}
                </div>
              </section>
            )}

            <section>
              <h2 className="border-b pb-2 text-xl font-bold">學習軌跡與微證書進度</h2>
              <div className="mt-4">
                <LearningProgress passed={passed} courseProgress={courseProgress} />
              </div>
            </section>

            {professionalCredentials.length > 0 && (
              <section>
                <h2 className="border-b pb-2 text-xl font-bold">專業證照／獎狀</h2>
                <ul className="mt-4 space-y-2 text-sm">
                  {professionalCredentials.map((credential) => (
                    <li key={credential.id} className="rounded-lg border p-3">
                      <b>{credential.name}</b>｜{credential.issuer}｜{credential.obtainedAt}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section>
              <RoleFitReport
                compact
                answers={getRoleFitAnswers(pendingAnswers, athleteId)}
                requirements={jobRequirements}
                completedCourseIds={passed}
              />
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
          本履歷由平台依你登錄的背景與訓練農場紀錄整理，企業端預設僅可識別匿名代號。運動背景為自填資料。認列時數依課程總時數與已完成單元比例換算，不代表實際觀看時長。請於匯出前檢視授權範圍；列印視窗可選擇「另存為 PDF」。
          <span className="hidden print:inline">
            <Printer className="ml-1 inline h-3 w-3" /> SecondHalf Athlete Career Profile
          </span>
        </footer>
      </article>
    </div>
  );
}
