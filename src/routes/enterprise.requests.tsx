import { createFileRoute } from "@tanstack/react-router";
import { Clock3, Lock, ShieldCheck, Unlock } from "lucide-react";
import { useStore } from "@/lib/store";

const STATUS = { pending: "等待授權", granted: "已解鎖", declined: "已婉拒" };
import { getAnonymousAthleteLabel } from "@/lib/anonymous-identity";

export const Route = createFileRoute("/enterprise/requests")({
  head: () => ({
    meta: [
      { title: "數據調閱中心｜SecondHalf 企業端" },
      {
        name: "description",
        content: "查看企業發出的運動員數據調閱請求與授權結果。",
      },
      { property: "og:title", content: "數據調閱中心｜SecondHalf 企業端" },
      { property: "og:description", content: "尊重隱私，依運動員授權解鎖學習紀錄。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Requests,
});

function Requests() {
  const { requests, sandboxHistory, activeDemoAccount, demoAthleteStates } = useStore();
  const rows = requests.filter((request) => request.company === activeDemoAccount.companyName);

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-xs font-bold text-sports-orange">DATA ACCESS</p>
        <h1 className="page-title text-4xl font-bold">數據調閱中心</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          此示範僅顯示匿名代號和授權狀態，不收集或揭露真實姓名與聯絡方式。
        </p>
      </div>
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm leading-6">
        目前的授權狀態只存在同一瀏覽器，localStorage 不是安全邊界。真正的跨企業隔離與運動員同意後解鎖必須由 Supabase
        RLS 或等效後端強制執行；本專案目前沒有 Supabase 專案連線。
      </div>
      <div className="grid grid-cols-3 gap-3">
        {(["pending", "granted", "declined"] as const).map((status) => (
          <div key={status} className="border-b-2 border-primary/20 bg-surface p-4">
            <p className="text-xs text-muted-foreground">{STATUS[status]}</p>
            <p className="mt-2 font-display text-3xl font-bold">
              {rows.filter((request) => request.status === status).length}
            </p>
          </div>
        ))}
      </div>
      <div className="space-y-4">
        {rows.map((request) => {
          const athleteState = demoAthleteStates[request.athleteId];
          const testCount = sandboxHistory.filter(
            (entry) => entry.athleteId === request.athleteId,
          ).length;
          return (
            <article key={`${request.athleteId}-${request.company}`} className="panel p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold">
                    {getAnonymousAthleteLabel(request.athleteId)}
                  </h2>
                  <p className="text-xs text-muted-foreground">詳細學習日誌與職能測驗紀錄</p>
                </div>
                <span
                  className={`flex items-center gap-2 rounded px-3 py-1.5 text-xs font-semibold ${request.status === "granted" ? "bg-accent text-primary" : "bg-secondary text-muted-foreground"}`}
                >
                  {request.status === "granted" ? (
                    <Unlock className="h-4 w-4" />
                  ) : request.status === "pending" ? (
                    <Clock3 className="h-4 w-4" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                  {STATUS[request.status]}
                </span>
              </div>
              {request.status === "granted" ? (
                <div className="mt-5 grid gap-4 border-t pt-4 sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-muted-foreground">總經驗值</p>
                    <p className="mt-1 text-xl font-bold text-primary">
                      {athleteState?.exp ?? 0} EXP
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">歷史沙盒測驗</p>
                    <p className="mt-1 text-xl font-bold">{testCount} 次</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">已完訓課程</p>
                    <p className="mt-1 text-xl font-bold">{new Set([...(athleteState?.passed ?? []), ...Object.entries(athleteState?.courseProgress ?? {}).filter(([, progress]) => progress >= 100).map(([courseId]) => courseId)]).size} 門</p>
                  </div>
                </div>
              ) : (
                <p className="mt-4 border-t pt-4 text-sm text-muted-foreground">
                  {request.status === "pending"
                    ? "尚未取得運動員授權，詳細資料維持鎖定。"
                    : "運動員已婉拒此次調閱，詳細資料不予公開。"}
                </p>
              )}
            </article>
          );
        })}
      </div>
      {rows.length === 0 && (
        <p className="py-12 text-center text-muted-foreground">尚無調閱請求</p>
      )}
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4" />
        僅在運動員同意後開放詳細資料。
      </p>
    </div>
  );
}
