import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/farm")({ beforeLoad: () => { throw redirect({ to: "/athlete/farm", statusCode: 301 }); } });
