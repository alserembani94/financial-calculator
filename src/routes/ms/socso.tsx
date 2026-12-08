import { createFileRoute } from "@tanstack/react-router";
import { EducationPage } from "#/education/EducationPage";

export const Route = createFileRoute("/ms/socso")({
	component: () => <EducationPage scheme="socso" />,
});
