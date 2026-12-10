import { createFileRoute, Outlet } from "@tanstack/react-router";
import { EnterpriseShell } from "@/components/EnterpriseShell";
export const Route = createFileRoute("/enterprise")({ component: EnterpriseLayout });
function EnterpriseLayout() { return <EnterpriseShell><Outlet /></EnterpriseShell>; }
