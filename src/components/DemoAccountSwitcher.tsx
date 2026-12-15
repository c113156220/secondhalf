import { useNavigate } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { DEMO_ACCOUNTS, getDemoAccount } from "@/lib/demo-accounts";

export function DemoAccountSwitcher() {
  const navigate = useNavigate();
  const { activeDemoAccountId, setActiveDemoAccount, resetDemoData, showToast } = useStore();

  const switchAccount = (accountId: string) => {
    if (!setActiveDemoAccount(accountId)) {
      showToast("帳號切換失敗，請確認瀏覽器允許儲存示範資料。");
      return;
    }
    const account = getDemoAccount(accountId);
    navigate({ to: account.type === "athlete" ? "/athlete" : "/enterprise" });
  };

  const reset = () => {
    showToast(
      resetDemoData() ? "所有示範帳號已恢復初始資料。" : "重置失敗，瀏覽器無法儲存示範資料。",
    );
  };

  return (
    <div className="flex items-center gap-1.5">
      <label className="sr-only" htmlFor="demo-account-switcher">
        切換演示帳號（Demo）
      </label>
      <select
        id="demo-account-switcher"
        aria-label="切換演示帳號（Demo）"
        className="h-9 max-w-48 px-2 text-xs sm:max-w-64"
        value={activeDemoAccountId}
        onChange={(event) => switchAccount(event.target.value)}
      >
        <optgroup label="運動員帳號">
          {DEMO_ACCOUNTS.filter((account) => account.type === "athlete").map((account) => (
            <option key={account.id} value={account.id}>
              {account.label}・{account.subtitle}
            </option>
          ))}
        </optgroup>
        <optgroup label="企業帳號">
          {DEMO_ACCOUNTS.filter((account) => account.type === "enterprise").map((account) => (
            <option key={account.id} value={account.id}>
              {account.label}
            </option>
          ))}
        </optgroup>
      </select>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-9 w-9 shrink-0"
        aria-label="重置示範資料"
        title="重置全部示範資料"
        onClick={reset}
      >
        <RotateCcw className="h-4 w-4" />
      </Button>
    </div>
  );
}
