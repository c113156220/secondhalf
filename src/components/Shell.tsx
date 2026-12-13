import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { HelpCircle, Menu, X, MessageCircle, ChevronDown } from "lucide-react";
import { DemoPageGuide } from "@/components/DemoPageGuide";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Modal } from "./Modal";
import { NotificationBell } from "./NotificationBell";

const NAV = [
  { to: "/athlete", label: "戰績中心" },
  { to: "/athlete/sandbox", label: "職能沙盒" },
  { to: "/athlete/farm", label: "訓練農場" },
  { to: "/athlete/resume", label: "職涯履歷" },
  { to: "/athlete/mentors", label: "企業教練團" },
] as const;

const SPORT_POSITIONS: Record<string, string[]> = {
  籃球: ["控球後衛", "得分後衛", "小前鋒", "大前鋒", "中鋒"],
  田徑: ["短跑", "中長跑", "跳遠／跳高", "接力"],
  游泳: ["自由式", "蛙式", "仰式", "蝶式", "混合式"],
  棒球: ["投手", "捕手", "內野手", "外野手"],
  足球: ["前鋒", "中場", "後衛", "守門員"],
  其他: ["隊員", "隊長", "其他位置"],
};

const STEPS = [
  { icon: "🏟️", title: "職場戰情室", text: "歡迎來到職場戰情室！我們將把你的賽場天賦轉化為職場武器。" },
  { icon: "🧪", title: "職能沙盒", text: "在『職能沙盒』中切換角色，找出最適合你的職場球風。" },
  { icon: "🌱", title: "訓練農場", text: "前往『訓練農場』補足技能，獲取企業的保障面試承諾。" },
  { icon: "🧑‍🏫", title: "教練團", text: "在『教練團』預約學長姐導師，為你的職涯解惑。" },
];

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
  const { isFirstVisit, setIsFirstVisit, hydrated, showToast, athleteProfile, setAthleteProfile } = useStore();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [help, setHelp] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [step, setStep] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [sport, setSport] = useState("籃球");
  const [position, setPosition] = useState("控球後衛");
  const [years, setYears] = useState(5);
  const [leadershipYears, setLeadershipYears] = useState(3);
  const [nickname, setNickname] = useState("");
  const [athleteStatus, setAthleteStatus] = useState<"active" | "retired">("active");
  const [ageGroup, setAgeGroup] = useState<"20-24" | "25-30" | "31-40" | "41-45">("20-24");

  const currentStep = STEPS[step] ?? STEPS[0];
  const navCls = "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition hover:text-foreground";
  const activeCls = "rounded-md px-3 py-2 text-sm font-bold text-primary bg-accent";

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-4 px-4">
          <Button variant="ghost" className="lg:hidden" onClick={() => setMobile(!mobile)} aria-label="選單">
            {mobile ? <X /> : <Menu />}
          </Button>
          <Link to="/" className="font-display text-2xl font-bold italic ">
            SECOND<span className="text-primary">HALF</span>
          </Link>
          <nav className="hidden gap-1 lg:flex">
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} className={navCls} activeProps={{ className: activeCls }} activeOptions={{ exact: true }}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <NotificationBell />
            <Link to="/" className="hidden text-xs text-muted-foreground sm:block">切換身分 ↗</Link>
            <Button variant="ghost" onClick={() => setHelp(true)} className="btn-ghost flex items-center gap-1.5 !px-3 !py-1.5 text-sm">
              <HelpCircle className="h-4 w-4 text-primary" />
              <span className="hidden sm:inline">使用手冊</span>
            </Button>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground ring-2 ring-primary/40">
                王
              </div>
              <div className="hidden leading-tight md:block">
                <div className="text-sm font-semibold">{athleteProfile?.nickname || "王小明"}</div>
                <div className="text-xs text-primary">
                  {athleteProfile
                    ? `Lv.12 ${athleteProfile.sport}選手 (${athleteProfile.position})`
                    : "Lv.12 敏捷突擊者 (控球後衛)"}
                </div>
              </div>
            </div>
          </div>
        </div>
        {mobile && (
          <nav className="flex flex-col border-t px-4 py-2 lg:hidden">
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} onClick={() => setMobile(false)} className={navCls} activeProps={{ className: activeCls }} activeOptions={{ exact: true }}>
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

      {/* Onboarding */}
      <Modal open={hydrated && (isFirstVisit || !athleteProfile)} closable={false}>
        <div className="text-center">
          {step < STEPS.length ? (
            <>
              <div className="text-xs font-bold tracking-widest text-primary">STEP {step + 1} / {STEPS.length + 1}</div>
              <div key={step} className="animate-pop my-6 text-6xl">{currentStep?.icon}</div>
              <h2 className="text-3xl font-bold">{currentStep?.title}</h2>
              <p className="mt-3 text-muted-foreground">{currentStep?.text}</p>
              <div className="my-6 flex justify-center gap-2">
                {[...STEPS, { icon: "🏅", title: "球員檔案", text: "" }].map((_, i) => (
                  <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? "w-8 bg-primary" : "w-3 bg-muted"}`} />
                ))}
              </div>
              <div className="flex justify-between gap-3">
                <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)} className="btn-ghost disabled:invisible">上一步</Button>
                <Button variant="ghost" className="btn-primary" onClick={() => setStep(step + 1)}>下一步</Button>
              </div>
            </>
          ) : (
            <form
              className="text-left"
              onSubmit={(event) => {
                event.preventDefault();
                setAthleteProfile({ sport, position, years, leadershipYears, nickname: nickname.trim() || undefined, status: athleteStatus, ageGroup });
                setIsFirstVisit(false);
              }}
            >
              <div className="text-center">
                <p className="text-xs font-bold tracking-widest text-primary">ATHLETE PROFILE</p>
                <h2 className="mt-2 text-3xl font-bold">登錄你的運動背景</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {sport === "田徑" ? "準備好起跑了嗎？" : sport === "籃球" ? "準備好進入下半場了嗎？" : "讓你的賽場經驗成為職涯起點。"}
                </p>
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold sm:col-span-2">暱稱（選填，僅自己可見；企業端仍顯示匿名編號）
                  <input className="mt-2" type="text" maxLength={20} placeholder="未填則顯示示範名稱「王小明」" value={nickname} onChange={(event) => setNickname(event.target.value)} />
                </label>
                <label className="text-sm font-semibold">運動身分
                  <select className="mt-2" value={athleteStatus} onChange={(event) => setAthleteStatus(event.target.value as "active" | "retired")}>
                    <option value="active">現役</option>
                    <option value="retired">已退役</option>
                  </select>
                </label>
                <label className="text-sm font-semibold">年齡區間
                  <select className="mt-2" value={ageGroup} onChange={(event) => setAgeGroup(event.target.value as "20-24" | "25-30" | "31-40" | "41-45")}>
                    <option value="20-24">20–24 歲</option>
                    <option value="25-30">25–30 歲</option>
                    <option value="31-40">31–40 歲</option>
                    <option value="41-45">41–45 歲</option>
                  </select>
                </label>
                <label className="text-sm font-semibold">運動項目
                  <select className="mt-2" value={sport} onChange={(event) => {
                    const nextSport = event.target.value;
                    setSport(nextSport);
                    setPosition(SPORT_POSITIONS[nextSport]?.[0] ?? "其他位置");
                  }}>
                    {Object.keys(SPORT_POSITIONS).map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <label className="text-sm font-semibold">場上位置
                  <select className="mt-2" value={position} onChange={(event) => setPosition(event.target.value)}>
                    {(SPORT_POSITIONS[sport] ?? []).map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <label className="text-sm font-semibold">運動年資
                  <input className="mt-2" type="number" min={0} max={60} value={years} onChange={(event) => {
                    const nextYears = Math.min(60, Math.max(0, Number(event.target.value)));
                    setYears(nextYears);
                    setLeadershipYears((current) => Math.min(current, nextYears));
                  }} />
                </label>
                <label className="text-sm font-semibold">年資
                  <input className="mt-2" type="number" min={0} max={years} value={leadershipYears} onChange={(event) => setLeadershipYears(Math.min(years, Math.max(0, Number(event.target.value))))} />
                </label>
              </div>
              <div className="mt-6 flex justify-between gap-3">
                <Button type="button" variant="ghost" className="btn-ghost" onClick={() => setStep(STEPS.length - 1)}>上一步</Button>
                <Button type="submit" className="glow">完成登錄，開始養成</Button>
              </div>
            </form>
          )}
        </div>
      </Modal>


    </div>
  );
}
