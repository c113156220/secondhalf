import { useRouterState } from "@tanstack/react-router";
import { BookOpenCheck } from "lucide-react";

const PAGE_GUIDES: Record<string, { title: string; instructions: string; features: string }> = {
  "/": {
    title: "入口導覽",
    instructions: "選擇「我是運動員」或「我是企業端」進入對應示範流程。",
    features: "展示雙端入口與 SecondHalf 平台定位。",
  },
  "/athlete": {
    title: "個人戰績中心",
    instructions: "從賽季進度開始，查看訓練課程；可往下處理企業授權、通知與培訓建議。",
    features: "賽季 EXP、學習進度與微證書、企業請求、面試通知及徽章。",
  },
  "/athlete/sandbox": {
    title: "職能沙盒",
    instructions: "逐題回答企業情境，可選擇選項或自填作答，再提交給企業人工閱卷。",
    features: "綜合情境挑戰、原始作答保存、企業評估結果與培訓建議。",
  },
  "/athlete/farm": {
    title: "訓練農場",
    instructions: "瀏覽推薦課程或企業指派，開始單元並完成課程測驗。",
    features: "課程解鎖、學習進度、認列時數、完訓徽章與微證書。",
  },
  "/athlete/resume": {
    title: "職涯履歷",
    instructions: "檢視運動背景與實際訓練紀錄，使用「匯出 PDF／列印」展示履歷。",
    features: "履歷內容、課程進度、認列時數與已取得微證書。",
  },
  "/athlete/mentors": {
    title: "企業教練團",
    instructions: "選擇導師並預約可用時段；Demo 可使用模擬諮詢與回饋操作。",
    features: "導師專長、預約時段、諮詢與雙向評鑑。",
  },
  "/athlete/course-player": {
    title: "課程播放器",
    instructions: "完成目前單元以更新進度並解鎖後續章節；最後提交課程測驗。",
    features: "課程章節、進度追蹤、期末測驗及完訓憑證。",
  },
  "/enterprise": {
    title: "人才探索",
    instructions: "搜尋匿名人才並查看有紀錄的訓練進度；可申請調閱更多資料。",
    features: "匿名運動背景、課程進度與微證書、資料調閱請求。",
  },
  "/enterprise/pipeline": {
    title: "招募管線",
    instructions: "拖曳人才卡片或使用階段選單更新招募階段；轉向時可推薦訓練課程。",
    features: "招募階段管理、匿名人才訓練紀錄與課程推薦。",
  },
  "/enterprise/requests": {
    title: "數據調閱中心",
    instructions: "查看運動員對調閱請求的授權狀態；此頁為同一瀏覽器中的示範資料。",
    features: "授權狀態統計、已授權資料摘要與隱私流程展示。",
  },
  "/enterprise/sandbox": {
    title: "沙盒評量中心",
    instructions: "建立或產生情境題；檢視運動員原始作答與評分輔助建議後，由 HR 確認最終評分與評語。",
    features: "情境題管理、作答閱卷、Demo 評分建議、面試／轉向決策與追問題目。",
  },
  "/enterprise/esg": {
    title: "ESG 永續貢獻儀表板",
    instructions: "查看示範招募與課程資料的彙整結果，可列印或匯出 PDF。",
    features: "培訓時數、支持成果、招募管線及社會影響指標；數據未經稽核。",
  },
  "/coach": {
    title: "教練帳號",
    instructions: "選擇教練示範帳號，檢視導師資料及目前預約；可登出切換帳號。",
    features: "教練專長、帳號切換與諮詢預約狀態。",
  },
};

export function DemoPageGuide() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const route = pathname.endsWith("/") && pathname !== "/" ? pathname.slice(0, -1) : pathname;
  const guide = PAGE_GUIDES[route] ?? {
    title: "SecondHalf Demo",
    instructions: "使用頁面上的導覽連結切換功能，依提示完成示範操作。",
    features: "本平台展示運動員職涯培訓與企業人才探索流程。",
  };

  return (
    <details className="group mb-6 rounded-2xl border border-primary/20 bg-white/70 p-4 md:p-5">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-2 gap-y-1">
        <BookOpenCheck className="h-5 w-5 shrink-0 text-primary" />
        <h2 className="font-bold">DEMO｜使用說明與功能</h2>
        <span className="max-w-full break-words rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">
          {guide.title}
        </span>
        <span className="ml-auto text-xs text-muted-foreground group-open:hidden">展開</span>
        <span className="ml-auto hidden text-xs text-muted-foreground group-open:inline">收合</span>
      </summary>
      <div className="mt-3 grid gap-2 text-sm leading-6 md:grid-cols-2 md:gap-6">
        <p>
          <b>如何操作：</b>
          {guide.instructions}
        </p>
        <p>
          <b>本頁功能：</b>
          {guide.features}
        </p>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Demo 示範資料僅供流程展示，並非正式服務或經稽核的實際成果。
      </p>
    </details>
  );
}
