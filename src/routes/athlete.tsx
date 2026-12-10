import { createFileRoute, Outlet } from "@tanstack/react-router";
import { Shell } from "@/components/Shell";
export const Route = createFileRoute("/athlete")({ component: AthleteLayout });
function AthleteLayout() { return <Shell><Outlet /></Shell>; }
