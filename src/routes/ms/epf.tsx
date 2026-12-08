import { createFileRoute } from "@tanstack/react-router";
import { EducationPage } from "#/education/EducationPage";

export const Route = createFileRoute("/ms/epf")({
	component: () => <EducationPage scheme="epf" />,
});
