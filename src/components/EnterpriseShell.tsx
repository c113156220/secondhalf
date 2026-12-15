import { Link, useRouterState } from "@tanstack/react-router";
import {
  Search,
  ShieldCheck,
  FlaskConical,
  ArrowLeft,
  ChartNoAxesCombined,
  KanbanSquare,
} from "lucide-react";
import { NotificationBell } from "@/components/NotificationBell";
import { DemoPageGuide } from "@/components/DemoPageGuide";
import logoMark from "@/assets/logo-mark.png";
import logoWord from "@/assets/logo-word.png";
import { DemoAccountSwitcher } from "@/components/DemoAccountSwitcher";
import { useStore } from "@/lib/store";
const NAV = [
  { to: "/enterprise", label: "人才探索", icon: Search },
  { to: "/enterprise/pipeline", label: "招募管線", icon: KanbanSquare },
  { to: "/enterprise/requests", label: "數據調閱中心", icon: ShieldCheck },
  { to: "/enterprise/sandbox", label: "沙盒評量中心", icon: FlaskConical },
  { to: "/enterprise/esg", label: "ESG 成效", icon: ChartNoAxesCombined },
] as const;
export function EnterpriseShell({ children }: { children: React.ReactNode }) {
  const { activeDemoAccount } = useStore();
  const isPipeline = useRouterState({
    select: (state) => state.location.pathname === "/enterprise/pipeline",
  });
  const widthClass = isPipeline ? "max-w-none" : "max-w-[1600px]";

  return (
    <div className="min-h-screen w-full min-w-0">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur">
        <div className={`mx-auto flex h-20 items-center justify-between gap-4 px-4 md:px-6 ${widthClass}`}>
          <Link to="/" className="flex items-center gap-3" aria-label="SecondHalf 首頁">
            <img src={logoMark} alt="" width={48} height={37} className="h-9 w-auto" />
            <img src={logoWord} alt="SECONDHALF" width={160} height={19} className="hidden h-4 w-auto xl:block" />
            <span className="ml-1 border-l pl-3 text-xs font-medium text-muted-foreground">企業端</span>
          </Link>
          <nav className="mx-auto hidden min-w-0 gap-1 rounded-full bg-white p-1.5 shadow-sm xl:flex">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: true }}
                className="flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition hover:bg-accent hover:text-foreground"
                activeProps={{ className: "bg-foreground text-background hover:bg-foreground hover:text-background" }}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-4">
            <DemoAccountSwitcher />
            <NotificationBell />
            <Link to="/" className="hidden items-center gap-2 text-xs text-muted-foreground 2xl:flex">
              <ArrowLeft className="h-4 w-4" />
              切換身分
            </Link>
          </div>
        </div>
        <nav className="mx-4 mb-2 flex min-w-0 gap-1 overflow-x-auto rounded-full bg-white p-1.5 shadow-sm xl:hidden">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: true }}
              className="flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-muted-foreground"
              activeProps={{ className: "bg-foreground text-background" }}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <div className={`mx-auto w-full min-w-0 ${widthClass}`}>
        <div className="mb-2 px-4 pt-2 text-xs text-muted-foreground md:px-8">
          {activeDemoAccount.companyName ?? "SecondHalf"}・{activeDemoAccount.department ?? "人才招募部"}
        </div>
        <main className="min-w-0 p-4 py-4 md:p-8 md:pt-4">
          <DemoPageGuide />
          {children}
        </main>
      </div>
    </div>
  );
}
