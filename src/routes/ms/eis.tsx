import { createFileRoute } from "@tanstack/react-router";
import { EducationPage } from "#/education/EducationPage";

export const Route = createFileRoute("/ms/eis")({
	component: () => <EducationPage scheme="eis" />,
});
