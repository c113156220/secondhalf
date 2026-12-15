import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Menu } from "lucide-react";
import { DemoPageGuide } from "@/components/DemoPageGuide";
import logoMark from "@/assets/logo-mark.png";
import logoWord from "@/assets/logo-word.png";
import heroAthlete from "@/assets/hero-athlete.webp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SecondHalf｜運動員與企業職涯平台" },
      { name: "description", content: "選擇運動員或企業身分，開啟賽場之外的第二個主場。" },
      { property: "og:title", content: "SecondHalf｜開啟你的第二個主場" },
      { property: "og:description", content: "運動員職涯成長與企業人才探索的雙向平台。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Portal,
});

const NAV_LINKS = [
  { label: "首頁", to: "/" },
  { label: "運動員沙盒", to: "/athlete/sandbox" },
  { label: "企業沙盒", to: "/enterprise/sandbox" },
  { label: "人才探索", to: "/enterprise" },
  { label: "職涯履歷", to: "/athlete/resume" },
] as const;

const INK = "text-[#3a3a3a]";
const GOLD = "bg-[#bfa863] text-[#3a3a3a]";

function Portal() {
  return (
    <div className={`relative min-h-screen overflow-hidden bg-[#efece6] ${INK}`}>
      {/* 柔和漸層背景 */}
      <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-40 h-[520px] w-[520px] rounded-full bg-[#d9e2f0] opacity-80 blur-[110px]" />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 -right-40 h-[560px] w-[560px] rounded-full bg-[#f6ddd8] opacity-80 blur-[110px]" />

      <header className="relative z-20 mx-auto flex h-20 max-w-[1280px] items-center justify-between px-5 md:px-10">
        <Link to="/" className="flex items-center gap-3" aria-label="SecondHalf 首頁">
          <img src={logoMark} alt="" width={48} height={37} className="h-9 w-auto md:h-11" />
          <img src={logoWord} alt="SECONDHALF" width={160} height={19} className="h-4 w-auto md:h-5" />
        </Link>

        <nav aria-label="主要導覽" className="hidden items-center gap-1 rounded-full bg-white p-1.5 shadow-sm md:flex">
          {NAV_LINKS.map((item, index) => (
            <Link
              key={item.to}
              to={item.to}
              className={`rounded-full px-5 py-2 text-sm font-medium transition-colors ${index === 0 ? "bg-[#3a3a3a] text-white" : "text-[#555] hover:bg-[#f1eee8]"}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link to="/athlete" className={`hidden rounded-full px-5 py-2.5 text-sm font-bold md:inline-block ${GOLD}`}>
            開始體驗
          </Link>
          <details className="relative md:hidden">
            <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full bg-white shadow-sm" aria-label="開啟選單">
              <Menu className="h-5 w-5" />
            </summary>
            <div className="absolute right-0 top-12 z-30 w-48 rounded-2xl bg-white p-2 shadow-lg">
              {NAV_LINKS.map((item) => (
                <Link key={item.to} to={item.to} className="block rounded-xl px-4 py-3 text-sm font-medium hover:bg-[#f1eee8]">
                  {item.label}
                </Link>
              ))}
            </div>
          </details>
        </div>
      </header>

      <main>
        <section className="relative mx-auto min-h-[calc(100svh-5rem)] max-w-[1280px] px-5 md:grid md:min-h-[640px] md:grid-cols-2 md:items-center md:px-10">
          <div className="relative z-10 pt-6 md:pt-0">
            <p className="hidden w-fit bg-[#3a3a3a] px-3 py-1.5 text-sm font-medium text-white md:block">運動員 × 企業 職涯媒合</p>
            <h1 className="mt-0 text-[2.75rem] font-black leading-[1.12] tracking-tight md:mt-6 md:text-7xl md:leading-[1.1]">
              開啟你的
              <br />
              <span className="bg-[linear-gradient(transparent_62%,#f6e478_62%)]">第二個主場</span>
            </h1>
            <p className="mt-4 text-base font-medium text-[#444] md:mt-6 md:text-xl">把賽場天賦，帶進職涯下一站。</p>

            <div className="mt-8 hidden gap-4 md:flex">
              <EntryLinks />
            </div>

            <dl className="mt-12 hidden gap-10 md:flex">
              {[
                ["5 題", "情境測驗"],
                ["4 維度", "行為特質"],
                ["匿名", "企業端檢視"],
              ].map(([value, label]) => (
                <div key={label}>
                  <dt className="text-2xl font-black">{value}</dt>
                  <dd className="mt-1 text-sm text-[#6b6b6b]">{label}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* 人物與圓形襯底 */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center md:pointer-events-auto md:relative md:inset-auto md:h-[640px] md:items-end md:self-end">
            <div aria-hidden className="absolute bottom-28 h-[300px] w-[300px] rounded-full bg-[#e8e0cb] md:bottom-8 md:h-[400px] md:w-[400px]" />
            <img
              src={heroAthlete}
              alt="手持籃球的運動員"
              width={668}
              height={1000}
              className="relative h-[500px] w-auto drop-shadow-[18px_22px_30px_rgba(20,30,70,0.22)] md:h-[600px]"
            />
          </div>

          {/* 手機版入口面板 */}
          <div className="absolute inset-x-5 bottom-5 z-10 rounded-[28px] bg-white/90 p-3 shadow-lg backdrop-blur md:hidden">
            <div className="flex gap-3">
              <EntryLinks />
            </div>
          </div>
        </section>

        <div className="relative mx-auto max-w-[1280px] px-5 pb-10 md:px-10">
          <DemoPageGuide />
        </div>
      </main>

      <footer className="relative mx-auto flex max-w-[1280px] justify-between border-t border-[#d9d4c8] px-5 py-5 text-xs text-[#6b6b6b] md:px-10">
        <span>SECONDHALF © 2026</span>
        <span>每一種天賦，都有下一場。</span>
      </footer>
    </div>
  );
}

function EntryLinks() {
  return (
    <>
      <Link to="/athlete" className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-3.5 text-sm font-bold shadow-sm md:flex-none md:px-8 md:py-4 md:text-base transition-opacity hover:opacity-90 ${GOLD}`}>
        我是運動員
        <ArrowUpRight className="h-5 w-5" />
      </Link>
      <Link to="/enterprise" className="inline-flex flex-1 items-center justify-center rounded-full border-2 border-[#3a3a3a] px-4 py-3 text-sm font-bold md:flex-none md:px-8 md:py-3.5 md:text-base transition-colors hover:bg-[#3a3a3a] hover:text-white">
        我是企業
      </Link>
    </>
  );
}
