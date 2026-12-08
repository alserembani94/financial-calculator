import { createFileRoute } from "@tanstack/react-router";
import { SalaryScreen } from "#/salary/SalaryScreen";

export const Route = createFileRoute("/ms/salary")({ component: SalaryScreen });
