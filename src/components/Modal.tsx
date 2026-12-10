import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

export function Modal({
  open,
  onClose,
  children,
  closable = true,
}: {
  open: boolean;
  onClose?: () => void;
  children: ReactNode;
  closable?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    ref.current?.focus();
    const keydown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && closable) onClose?.();
      if (e.key !== "Tab") return;
      const items = ref.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input, select, textarea, [tabindex="0"]');
      const first = items?.[0]; const last = items?.[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", keydown);
    return () => { document.removeEventListener("keydown", keydown); if (previous instanceof HTMLElement) previous.focus(); };
  }, [open, closable, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm animate-in fade-in">
      <div ref={ref} role="dialog" aria-modal="true" aria-label="對話視窗" tabIndex={-1} className="panel glow relative max-h-[90dvh] w-full max-w-lg overflow-y-auto p-6 animate-in zoom-in-95">
        {closable && onClose && (
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="關閉" className="absolute right-4 top-4 text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </Button>
        )}
        {children}
      </div>
    </div>
  );
}
