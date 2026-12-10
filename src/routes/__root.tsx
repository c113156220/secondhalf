import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { ArrowLeftRight } from "lucide-react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { StoreProvider } from "@/lib/store";
import { useStore } from "@/lib/store";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "SecondHalf｜退役運動員職涯孵化平台" },
      { name: "description", content: "專為退役運動員打造的全鏈路職涯孵化與學習平台。" },
      { property: "og:title", content: "SecondHalf｜退役運動員職涯孵化平台" },
      { property: "og:description", content: "把賽場天賦轉化為職場武器。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,700;1,700&family=Noto+Sans+TC:wght@400;500;700&display=swap",
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hant">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <StoreProvider>
        <Outlet />
        <GlobalFeedback />
      </StoreProvider>
    </QueryClientProvider>
  );
}

function GlobalFeedback() { const { toast, storageError } = useStore(); const router = useRouter(); const path = router.state.location.pathname; const onAthlete = path.startsWith("/athlete") || path === "/"; return <>{storageError && <div role="alert" className="fixed bottom-20 left-4 right-4 z-[60] border bg-sports-orange-soft p-3 text-sm text-foreground">瀏覽器無法儲存資料，重新整理後可能不會保留。</div>}{toast && <div role="status" className="panel fixed bottom-6 left-1/2 z-[60] w-[90%] max-w-md -translate-x-1/2 border-primary/30 p-4 text-sm animate-in slide-in-from-bottom-4">{toast}</div>}<button type="button" onClick={() => router.navigate({ to: onAthlete ? "/enterprise" : "/athlete" })} className="fixed bottom-4 right-4 z-[55] inline-flex items-center gap-2 rounded-full border bg-primary px-4 py-3 text-sm font-bold text-primary-foreground shadow-xl transition hover:-translate-y-0.5 hover:bg-primary/90" aria-label={onAthlete ? "切換至企業端" : "切換至運動員端"}><ArrowLeftRight className="h-4 w-4" /><span>{onAthlete ? "企業端" : "運動員端"}</span></button></>; }
