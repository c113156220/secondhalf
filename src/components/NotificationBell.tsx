import { useState } from "react";
import { Bell } from "lucide-react";
import { useStore } from "@/lib/store";
import { useRouterState } from "@tanstack/react-router";

export function NotificationBell() {
  const {
    notifications,
    markNotificationRead,
    activeAthleteId,
    activeDemoAccount,
    matchRecords,
  } = useStore();
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const visibleNotifications = pathname.startsWith("/athlete")
    ? notifications.filter(
        (notification) => (notification.athleteId ?? "SH-012") === (activeAthleteId ?? "SH-012"),
      )
    : [
        ...notifications.filter(
          (notification) => notification.company === activeDemoAccount.companyName,
        ),
        ...matchRecords
          .filter((record) => record.company === activeDemoAccount.companyName)
          .map((record) => {
            const applicationStatus = ["已應徵", "評估中"].includes(record.status);
            const title = applicationStatus
              ? "收到匿名職缺申請"
              : record.status === "面試中"
                ? "已建立面試邀請"
                : "媒合狀態已更新";
            const message = applicationStatus
              ? `${record.athleteId} 已申請「${record.jobTitle}」。`
              : record.status === "面試中"
                ? `已邀請 ${record.athleteId} 參加「${record.jobTitle}」面試。`
                : `${record.athleteId} 在「${record.jobTitle}」的進度已更新為「${record.status}」。`;
            const latest = record.timeline.at(-1);
            return {
              id: `match-${record.id}-${record.status}`,
              title,
              message,
              createdAt: new Date().toISOString(),
              target: "/enterprise/pipeline",
              read: false,
              kind: "request" as const,
              athleteId: record.athleteId,
              company: record.company,
            };
          }),
      ].filter((notification, index, list) =>
        list.findIndex((item) => item.title === notification.title && item.message === notification.message) === index,
      );
  const unread = visibleNotifications.filter((notification) => !notification.read).length;
  const sorted = [...visibleNotifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`通知${unread > 0 ? `，${unread} 則未讀` : ""}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border bg-background text-foreground hover:bg-accent"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full border-2 border-background bg-destructive" />
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-xl">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <p className="font-bold">通知</p>
            <span className="text-xs text-muted-foreground">{unread} 則未讀</span>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {sorted.length === 0 ? (
              <p className="p-5 text-center text-sm text-muted-foreground">目前沒有通知</p>
            ) : (
              sorted.map((notification) => (
                <a
                  key={notification.id}
                  href={notification.target}
                  onClick={() => {
                    markNotificationRead(notification.id);
                    setOpen(false);
                  }}
                  className={`block border-b px-4 py-3 transition hover:bg-accent ${notification.read ? "opacity-70" : "bg-primary/5"}`}
                >
                  <div className="flex items-start gap-2">
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.read ? "bg-muted-foreground/30" : "bg-destructive"}`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{notification.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{notification.message}</p>
                      <time className="mt-2 block text-[10px] text-muted-foreground">
                        {new Date(notification.createdAt).toLocaleString("zh-TW", {
                          timeZone: "Asia/Taipei",
                          year: "numeric",
                          month: "2-digit",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                          hour12: false,
                        })}
                      </time>
                    </div>
                  </div>
                </a>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
