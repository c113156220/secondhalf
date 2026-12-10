import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Trophy, Building2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DemoPageGuide } from "@/components/DemoPageGuide";
import sportsImage from "@/assets/portal-sports.jpg";
export const Route = createFileRoute("/")({ head: () => ({ meta: [
  { title: "SecondHalf｜運動員與企業職涯平台" }, { name: "description", content: "選擇運動員或企業身分，開啟賽場之外的第二個主場。" },
  { property: "og:title", content: "SecondHalf｜開啟你的第二個主場" }, { property: "og:description", content: "運動員職涯成長與企業人才探索的雙向平台。" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
] }), component: Portal });
function Portal() { return <div className="min-h-screen bg-surface">
  <header className="mx-auto flex h-20 max-w-[1600px] items-center justify-between px-6"><Link to="/" className="font-display text-3xl font-bold italic">SECOND<span className="text-primary">HALF</span><span className="text-sports-orange">.</span></Link><span className="text-xs font-semibold text-muted-foreground">賽場之外，下一個主場。</span></header>
  <div className="mx-auto max-w-[1600px] px-6"><DemoPageGuide /></div>
  <section className="relative mx-auto min-h-[380px] max-w-[1600px] overflow-hidden md:min-h-[430px]">
    <img src={sportsImage} width={1536} height={1024} alt="在藍色球場上手持籃球的運動員" className="absolute inset-0 h-full w-full object-cover object-[65%_center] md:object-top" />
    <div className="relative px-6 py-12 md:px-14 md:py-20"><p className="mb-4 text-sm font-bold text-primary">THE NEXT CHAPTER</p><h1 className="font-display text-6xl font-bold italic md:text-8xl">SECOND<br /><span className="text-primary">HALF.</span></h1><p className="mt-6 text-xl font-bold">開啟你的第二個主場</p><p className="mt-2 max-w-[220px] text-sm text-foreground">把賽場天賦，帶進職涯下一站。</p></div>
  </section>
  <section className="mx-auto max-w-[1600px] px-6 py-8 md:py-10"><div className="mb-5 flex items-center justify-between"><h2 className="text-xl font-bold">選擇你的上場身分</h2><span className="font-display text-sm text-muted-foreground">CHOOSE YOUR SIDE</span></div>
    <div className="grid gap-4 md:grid-cols-2">
      <Button asChild variant="outline" className="group h-auto justify-start whitespace-normal border p-7 text-left hover:border-primary md:p-8"><Link to="/athlete"><div className="flex w-full items-center gap-5"><div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-accent text-primary"><Trophy className="!h-7 !w-7" /></div><div className="flex-1"><p className="font-display text-xs text-primary">FOR ATHLETES</p><h3 className="mt-1 text-2xl font-bold">我是運動員</h3><p className="mt-2 text-sm text-muted-foreground">探索職能・累積戰績・找到下一個位置</p></div><ArrowUpRight className="!h-6 !w-6 text-primary" /></div></Link></Button>
      <Button asChild variant="outline" className="group h-auto justify-start whitespace-normal border p-7 text-left hover:border-sports-orange md:p-8"><Link to="/enterprise"><div className="flex w-full items-center gap-5"><div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-sports-orange-soft text-sports-orange"><Building2 className="!h-7 !w-7" /></div><div className="flex-1"><p className="font-display text-xs text-sports-orange">FOR ENTERPRISES</p><h3 className="mt-1 text-2xl font-bold">我是企業端</h3><p className="mt-2 text-sm text-muted-foreground">探索人才・發出邀請・打造實戰情境</p></div><ArrowRight className="!h-6 !w-6 text-sports-orange" /></div></Link></Button>
    </div>
  </section><footer className="mx-auto flex max-w-[1600px] justify-between border-t px-6 py-5 text-xs text-muted-foreground"><span>SECONDHALF © 2026</span><span>每一種天賦，都有下一場。</span></footer>
</div>; }
