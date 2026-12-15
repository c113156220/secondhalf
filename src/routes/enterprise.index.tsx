import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowUpRight, Lock, Search, ShieldCheck } from "lucide-react";
import { LearningProgress } from "@/components/LearningProgress";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { ATHLETES } from "@/lib/athletes";
import { getAnonymousAthleteLabel } from "@/lib/anonymous-identity";

export const Route = createFileRoute("/enterprise/")({
  head: () => ({
    meta: [
      { title: "人才探索｜SecondHalf 企業端" },
      { name: "description", content: "依匿名運動背景與訓練農場完訓紀錄探索人才。" },
      { property: "og:title", content: "人才探索｜SecondHalf 企業端" },
      { property: "og:description", content: "查看運動背景與可驗證的學習成果。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Scout,
});

function Scout() {
  const {
    requests,
    requestAccess,
    showToast,
    hydrated,
    activeDemoAccount,
    demoAthleteStates,
    sandboxHistory,
  } = useStore();
  const companyName = activeDemoAccount.companyName ?? "星海科技股份有限公司";
  const [query, setQuery] = useState("");
  const [sport, setSport] = useState("全部");
  const visible = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return ATHLETES.filter(
      (athlete) =>
        (sport === "全部" || athlete.sport === sport) &&
        `${getAnonymousAthleteLabel(athlete.id)} ${athlete.sport} ${athlete.position}`
          .toLocaleLowerCase()
          .includes(normalizedQuery),
    );
  }, [query, sport]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="page-title text-4xl font-bold">人才探索</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          本季人才池 <b className="text-foreground">{ATHLETES.length}</b> 位運動員・匿名背景與訓練紀錄
        </p>
      </header>

      <section className="panel p-5">
        <h2 className="font-bold">以可查證的訓練紀錄了解人才</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          不再呈現推估的能力分數或職位契合度；課程進度與微證書依訓練農場紀錄顯示。
        </p>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <input
            aria-label="搜尋匿名編號或運動背景"
            placeholder="搜尋匿名編號或運動背景"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-10"
          />
        </label>
        <select
          aria-label="運動項目"
          className="sm:max-w-40"
          value={sport}
          onChange={(event) => setSport(event.target.value)}
        >
          {["全部", "籃球", "游泳", "棒球", "田徑"].map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </div>

      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm leading-6">
        人才卡片不顯示姓名或聯絡資料。訓練紀錄只來自平台已保存的課程進度；未有紀錄時不推估或補值。示範資料儲存在瀏覽器，非後端權限或真正的企業資料隔離。
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {visible.map((athlete) => {
          const athleteState = demoAthleteStates[athlete.id];
          const latestHistory = [...sandboxHistory]
            .filter((entry) => entry.athleteId === athlete.id)
            .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
          const request = requests.find(
            (item) => item.athleteId === athlete.id && item.company === companyName,
          );
          return (
            <article key={athlete.id} className="panel p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-bold">
                    {getAnonymousAthleteLabel(athlete.id)}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {athlete.sport}・{athlete.position}・{athlete.age}歲
                  </p>
                </div>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Lock className="h-3 w-3" />
                  匿名檔案
                </span>
              </div>
              <div className="my-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">
                  {athleteState?.exp ?? athlete.exp} EXP
                </span>
              </div>
              <div className="mb-5">
                <h3 className="mb-3 font-bold">訓練軌跡與微證書</h3>
                <LearningProgress
                  compact
                  passed={athleteState?.passed ?? []}
                  courseProgress={athleteState?.courseProgress ?? {}}
                />
              </div>
              {latestHistory && (
                <div className="mb-4 rounded-lg border border-primary/20 bg-primary/5 p-3">
                  <p className="text-xs font-bold text-primary">最新職能沙盒結果</p>
                  <p className="mt-1 text-sm font-semibold">
                    {latestHistory.analysis.familyName}・
                    {latestHistory.analysis.roles[0]?.name ?? "職能分析完成"}{" "}
                    {latestHistory.analysis.roles[0]?.percentage ?? 0}%
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {new Date(latestHistory.submittedAt).toLocaleDateString("zh-TW")} 更新
                  </p>
                </div>
              )}
              {request?.status === "granted" && (
                <div className="mb-4 grid gap-2 border-t pt-4 sm:grid-cols-3">
                  <div className="rounded-md bg-secondary p-3">
                    <p className="text-[11px] text-muted-foreground">運動背景</p>
                    <p className="mt-1 text-sm font-bold">{athleteState?.athleteProfile?.sport ?? athlete.sport}・{athleteState?.athleteProfile?.position ?? athlete.position}</p>
                  </div>
                  <div className="rounded-md bg-secondary p-3">
                    <p className="text-[11px] text-muted-foreground">已完訓課程</p>
                    <p className="mt-1 text-sm font-bold">{new Set([...(athleteState?.passed ?? []), ...Object.entries(athleteState?.courseProgress ?? {}).filter(([, progress]) => progress >= 100).map(([courseId]) => courseId)]).size} 門</p>
                  </div>
                  <div className="rounded-md bg-secondary p-3">
                    <p className="text-[11px] text-muted-foreground">沙盒測驗</p>
                    <p className="mt-1 text-sm font-bold">{sandboxHistory.filter((entry) => entry.athleteId === athlete.id).length} 次</p>
                  </div>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <span className="text-xs text-muted-foreground">
                  {request
                    ? { pending: "等待授權", granted: "已授權詳細資料", declined: "已婉拒" }[
                        request.status
                      ]
                    : "尚未調閱"}
                </span>
                {request ? (
                  <Button asChild variant="ghost" size="sm">
                    <Link to="/enterprise/requests">
                      <ShieldCheck className="mr-1 h-4 w-4" />
                      查看授權
                    </Link>
                  </Button>
                ) : (
                  <Button
                    disabled={!hydrated}
                    size="sm"
                    onClick={() => {
                      requestAccess(athlete.id);
                      showToast(`已向 ${getAnonymousAthleteLabel(athlete.id)} 發出資料調閱請求`);
                    }}
                  >
                    申請解鎖詳細資料 <ArrowUpRight className="ml-1 h-4 w-4" />
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {visible.length === 0 && (
        <p className="py-16 text-center text-muted-foreground">沒有符合條件的人才</p>
      )}
      <div className="flex flex-wrap gap-3 border-t pt-4">
        <Button asChild variant="outline">
          <Link to="/enterprise/pipeline">前往招募管線</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/enterprise/esg">查看 ESG 成效</Link>
        </Button>
      </div>
    </div>
  );
}
