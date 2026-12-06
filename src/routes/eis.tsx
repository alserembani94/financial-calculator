import { createFileRoute } from "@tanstack/react-router";
import { EducationPage } from "#/education/EducationPage";

export const Route = createFileRoute("/eis")({
	component: () => <EducationPage scheme="eis" />,
});
