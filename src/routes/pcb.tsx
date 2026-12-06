import { createFileRoute } from "@tanstack/react-router";
import { EducationPage } from "#/education/EducationPage";

export const Route = createFileRoute("/pcb")({
	component: () => <EducationPage scheme="pcb" />,
});
