import { CatchBoundary, useLocation } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { Button, Wordmark } from "#/design-system";
import { dropUnsaved } from "#/prefill/unsaved";
import { ClearSavedDetails } from "#/salary/shared/ClearSavedDetails";
import { clear } from "#/salary/storage";
import { isMalayPath } from "#/site/language";
import { PageLanguage, usePageHref, useWords } from "#/site/page-language";
import { SiteHeader } from "#/site/SiteHeader";
import { SITE_WORDS } from "#/site/words";

/**
 * What a page that fails shows (#496): the router's `defaultErrorComponent`, for a page that throws
 * while rendering or whose script doesn't load. It gives its own language, from the address, since
 * the root itself may be what failed. It never shows the error's text, which could hold a figure.
 */
export function ErrorScreen() {
	const pathname = useLocation({ select: (l) => l.pathname });
	return (
		<PageLanguage lang={isMalayPath(pathname) ? "ms" : "en"}>
			<ErrorPage />
		</PageLanguage>
	);
}

function ErrorPage() {
	const { ERROR_PAGE } = useWords(SITE_WORDS);
	const href = usePageHref();
	const heading = useRef<HTMLHeadingElement>(null);
	// What had focus is gone with the page: a screen reader hears what happened.
	useEffect(() => heading.current?.focus(), []);
	return (
		<div className="flex min-h-full flex-col">
			{/* The header reads what's saved, so it may be what failed: then the page does without. */}
			<CatchBoundary
				getResetKey={() => "header"}
				errorComponent={() => null}
				onCatch={() => {}}
			>
				<SiteHeader
					wholePageLoads
					wordmark={
						<Wordmark
							href={href("/")}
							routerOptions={{ reloadDocument: true }}
						/>
					}
				/>
			</CatchBoundary>
			<main className="mx-auto flex w-full page-width flex-col items-start gap-6 px-(--gutter-page) py-12">
				<div className="flex max-w-reading flex-col gap-3">
					<h1
						ref={heading}
						tabIndex={-1}
						className="font-display text-title-lg outline-none"
					>
						{ERROR_PAGE.heading}
					</h1>
					<p className="text-body text-content-secondary">
						{ERROR_PAGE.message}
					</p>
				</div>
				<Button onPress={() => window.location.reload()}>
					{ERROR_PAGE.reload}
				</Button>
				<div className="flex max-w-reading flex-col items-start gap-2">
					<p className="text-body text-content-secondary">{ERROR_PAGE.again}</p>
					{/* A saved record, or a prefilled link's held in this tab, may be what fails. */}
					<ClearSavedDetails
						onClear={() => {
							clear();
							dropUnsaved();
							window.location.reload();
						}}
					/>
				</div>
			</main>
		</div>
	);
}
