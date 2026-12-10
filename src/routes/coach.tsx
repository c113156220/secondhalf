import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, LogOut, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DemoPageGuide } from "@/components/DemoPageGuide";
import { MENTORS } from "@/lib/mentors";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/coach")({
  head: () => ({
    meta: [
      { title: "教練帳號｜SecondHalf" },
      { name: "description", content: "使用教練團示範帳號查看個人資料與預約。" },
    ],
  }),
  component: CoachAccount,
});

function CoachAccount() {
  const { coachAccountId, setCoachAccount, bookings, hydrated } = useStore();
  const mentor = MENTORS.find((item) => item.accountId === coachAccountId);

  if (!hydrated) {
    return (
      <main className="mx-auto max-w-[1600px] px-4 py-12" aria-live="polite">
        <DemoPageGuide />
        載入教練帳號中…
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-[1600px] px-4 py-10 md:px-8">
      <DemoPageGuide />
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-widest text-primary">MENTORSHIP</p>
          <h1 className="text-4xl font-bold">教練帳號</h1>
        </div>
        <Button asChild variant="ghost" className="btn-ghost">
          <Link to="/athlete/mentors">
            <ArrowLeft className="mr-2 h-4 w-4" />
            返回教練團
          </Link>
        </Button>
      </header>

      <section className="panel p-5 md:p-7">
        <div className="mb-6 rounded-md border border-primary/20 bg-accent/50 p-4 text-sm leading-6">
          這是免密碼的前端示範帳號，資料僅儲存在目前瀏覽器。正式登入、密碼管理與跨裝置帳號需要串接後端認證服務。
        </div>

        {mentor ? (
          <div>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-2xl font-bold text-primary">
                  {mentor.ini}
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    已登入示範帳號 · {mentor.accountName}
                  </p>
                  <h2 className="text-2xl font-bold">{mentor.name}</h2>
                  <p className="text-sm text-muted-foreground">{mentor.now}</p>
                </div>
              </div>
              <Button variant="outline" onClick={() => setCoachAccount(null)}>
                <LogOut className="mr-2 h-4 w-4" />
                登出
              </Button>
            </div>

            <div className="mt-6 border-t pt-5">
              <h3 className="font-bold">教練專長</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {mentor.past} → {mentor.now}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {mentor.tags.map((tag) => (
                  <span key={tag} className="rounded bg-secondary px-2.5 py-1 text-xs">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 border-t pt-5">
              <h3 className="font-bold">諮詢預約</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {bookings[mentor.id]
                  ? `目前預約時段：${bookings[mentor.id]}`
                  : "目前沒有預約時段。"}
              </p>
            </div>
          </div>
        ) : (
          <div>
            <h2 className="mb-4 text-lg font-bold">選擇教練示範帳號</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {MENTORS.map((item) => (
                <button
                  key={item.accountId}
                  type="button"
                  onClick={() => setCoachAccount(item.accountId)}
                  className="flex items-center gap-4 rounded-lg border bg-surface p-4 text-left transition hover:border-primary hover:bg-accent/40 focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-xl font-bold text-primary">
                    {item.ini}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{item.name}</span>
                    <span className="block text-xs text-muted-foreground">{item.accountName}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">{item.now}</span>
                  </span>
                  <UserRound className="h-4 w-4 shrink-0 text-primary" />
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
