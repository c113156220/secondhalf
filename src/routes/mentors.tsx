import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/mentors")({ beforeLoad: () => { throw redirect({ to: "/athlete/mentors", statusCode: 301 }); } });
