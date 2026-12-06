import { createFileRoute } from "@tanstack/react-router";
import { EducationPage } from "#/education/EducationPage";

export const Route = createFileRoute("/socso")({
	component: () => <EducationPage scheme="socso" />,
});
