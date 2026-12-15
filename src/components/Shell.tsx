import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { HelpCircle, Menu, X, MessageCircle, ChevronDown } from "lucide-react";
import { DemoPageGuide } from "@/components/DemoPageGuide";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "./NotificationBell";
import { DemoAccountSwitcher } from "@/components/DemoAccountSwitcher";
import logoMark from "@/assets/logo-mark.png";
import logoWord from "@/assets/logo-word.png";

const NAV = [
  { to: "/athlete", label: "戰績中心" },
  { to: "/athlete/sandbox", label: "職能沙盒" },
  { to: "/athlete/farm", label: "訓練農場" },
  { to: "/athlete/resume", label: "職涯履歷" },
  { to: "/athlete", label: "推薦職缺" },
  { to: "/athlete/mentors", label: "企業教練團" },
] as const;

const FAQ = [
  { q: "EXP 要怎麼獲得？", a: "完成課程測驗、職能沙盒挑戰、導師諮詢後的雙向評鑑，皆可獲得 EXP。" },
  { q: "企業可以看到我的哪些資料？", a: "預設僅公開戰績摘要。詳細學習日誌需經你在『數據隱私授權區』同意才會解鎖。" },
  { q: "保障面試是什麼？", a: "標示 🏆 的課程完訓並通過期末測驗後，合作企業承諾提供正式面試機會。" },
  { q: "可以中途換角色嗎？", a: "可以，職能沙盒會偵測卡關並建議『戰術轉換』，你也能隨時手動切換 Tab。" },
];

const GUIDE = [
  ["📊 戰績中心", "查看賽季進度、訓練課程與微證書、企業調閱請求與徽章櫃。"],
  ["🧪 職能沙盒", "在情境題中扮演 PM、業務、營運，探索適合的職場位置。"],
  ["🌱 訓練農場", "修習線上/線下課程，通過期末測驗取得企業承諾。"],
  ["🧑‍🏫 企業教練團", "預約退役學長姐或企業導師，諮詢後完成雙向評鑑。"],
];

export function Shell({ children }: { children: React.ReactNode }) {
  const { showToast, athleteProfile, activeAthleteId, activeDemoAccount } = useStore();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [help, setHelp] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const navCls = "whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition hover:bg-accent hover:text-foreground";
  const activeCls = "whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold bg-foreground text-background";

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-4 px-4">
          <Button variant="ghost" className="xl:hidden" onClick={() => setMobile(!mobile)} aria-label="選單">
            {mobile ? <X /> : <Menu />}
          </Button>
          <Link to="/" className="flex items-center gap-3" aria-label="SecondHalf 首頁">
            <img src={logoMark} alt="" width={48} height={37} className="h-9 w-auto" />
            <img src={logoWord} alt="SECONDHALF" width={160} height={19} className="hidden h-4 w-auto xl:block" />
          </Link>
          <nav className="mx-auto hidden gap-1 rounded-full bg-white p-1.5 shadow-sm xl:flex">
            {NAV.map((n) => (
              <Link key={`${n.to}-${n.label}`} to={n.to} className={navCls} activeProps={{ className: activeCls }} activeOptions={{ exact: true }}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 xl:ml-0">
            <DemoAccountSwitcher />
            <NotificationBell />
            <Link to="/" className="hidden whitespace-nowrap text-xs text-muted-foreground 2xl:block">切換身分 ↗</Link>
            <Button variant="ghost" onClick={() => setHelp(true)} className="btn-ghost flex items-center gap-1.5 !px-3 !py-1.5 text-sm">
              <HelpCircle className="h-4 w-4 text-primary" />
              <span className="hidden 2xl:inline">使用手冊</span>
            </Button>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground ring-2 ring-primary/40">
                SH
              </div>
              <div className="hidden leading-tight 2xl:block">
                <div className="text-sm font-semibold">{activeAthleteId ?? activeDemoAccount.label}</div>
                <div className="text-xs text-primary">
                  {athleteProfile
                    ? `Lv.12 ${athleteProfile.sport}選手 (${athleteProfile.position})`
                    : activeDemoAccount.subtitle}
                </div>
              </div>
            </div>
          </div>
        </div>
        {mobile && (
          <nav className="mx-4 mb-2 flex flex-col rounded-2xl bg-white p-2 shadow-sm xl:hidden">
            {NAV.map((n) => (
              <Link key={`${n.to}-${n.label}`} to={n.to} onClick={() => setMobile(false)} className={navCls} activeProps={{ className: activeCls }} activeOptions={{ exact: true }}>
                {n.label}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-[1600px] px-4 py-8">
        {pathname !== "/athlete/course-player" && <DemoPageGuide />}
        {children}
      </main>

      {/* Help drawer */}
      {help && <div className="fixed inset-0 z-50 bg-background/70" onClick={() => setHelp(false)} />}
      <aside
        className={`fixed right-0 top-0 z-50 h-full w-full max-w-md overflow-y-auto border-l bg-popover p-6 transition-transform duration-300 ${help ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-3xl font-bold">❓ 使用手冊</h2>
          <Button variant="ghost" onClick={() => setHelp(false)} aria-label="關閉"><X /></Button>
        </div>
        <h3 className="mb-3 text-lg font-bold text-primary">常見問題 FAQ</h3>
        <div className="space-y-2">
          {FAQ.map((f, i) => (
            <div key={i} className="rounded-lg border">
              <Button variant="ghost" className="flex w-full items-center justify-between p-3 text-left text-sm font-medium" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                {f.q}
                <ChevronDown className={`h-4 w-4 transition ${openFaq === i ? "rotate-180" : ""}`} />
              </Button>
              {openFaq === i && <p className="px-3 pb-3 text-sm text-muted-foreground">{f.a}</p>}
            </div>
          ))}
        </div>
        <h3 className="mb-3 mt-8 text-lg font-bold text-primary">功能說明</h3>
        <div className="space-y-3">
          {GUIDE.map(([t, d]) => (
            <div key={t} className="rounded-lg bg-secondary p-3">
              <div className="font-semibold">{t}</div>
              <div className="text-sm text-muted-foreground">{d}</div>
            </div>
          ))}
        </div>
        <Button variant="ghost"
          onClick={() => { setHelp(false); showToast("已通知平台客服，專員將於 24 小時內與您聯繫！"); }}
          className="btn-primary mt-8 flex w-full items-center justify-center gap-2"
        >
          <MessageCircle className="h-4 w-4" /> 聯繫平台客服
        </Button>
      </aside>


    </div>
  );
}
