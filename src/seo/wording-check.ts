// The brand's wording rules a machine can check (spec #27 §6.1), for the tests of the registry
// and of the files the build writes from it (#37).

import { escapeRegExp } from "../escape-reg-exp.ts";

/**
 * The words `docs/brand.md` lists under "Avoid" that a machine can check (spec #27 §6.1), as
 * whole words with their common endings ("goals", "recommended", "exactly", "shouldn't"),
 * case ignored.
 */
const AVOIDED = [
	"should",
	"recommend",
	"best",
	"guaranteed",
	"exact",
	"goal",
	"score",
	"rating",
	"financial freedom",
	"passive income",
	"hustle",
	"get rich",
];
const ENDINGS = "(?:s|es|d|ed|ly|ation|ations|n['’]t)?";

export function avoidedWords(text: string): string[] {
	return AVOIDED.filter((word) =>
		new RegExp(`\\b${word.replace(/ /g, "[\\s-]+")}${ENDINGS}\\b`, "i").test(
			text,
		),
	);
}

/**
 * The one link label allowed to name 2027 away from "not law": the link that ends the PCB page's
 * "Proposed in Budget 2027, not yet law" note, to the article on Budget 2027 (#162, #169). It
 * names an article page, which the check exempts, and it sits only inside that note (the
 * education page's tests). Taken out whole, so any other "2027" beside it is still checked.
 */
const ARTICLE_LINKS = /\bWhat Budget 2027 changes\b/g;

/**
 * Whether "2027" appears anywhere but next to "not law" or "not yet law": within 40 characters
 * before or after it, in the same sentence. Each "2027" is checked on its own, so one label can
 * cover a year on each side of it ("Proposed in Budget 2027, not yet law Budget 2027 would…").
 */
export function unlawfulYear(text: string): boolean {
	const rest = text.replace(ARTICLE_LINKS, " ");
	return [...rest.matchAll(/2027/g)].some(({ index }) => {
		const before = rest.slice(Math.max(0, index - 60), index);
		const after = rest.slice(index + 4, index + 64);
		return !(
			/not (?:yet )?law\b[^.]{0,40}$/i.test(before) ||
			/^[^.]{0,40}not (?:yet )?law\b/i.test(after)
		);
	});
}

/**
 * The Malay words to avoid (#110), parsed from the documents: `CONTEXT.md`'s "_Avoid in Malay_"
 * lines and the "Avoid" column of docs/brand.md's Malay words table. Lower case, sorted.
 */
export function documentedMalayAvoids(
	context: string,
	brand: string,
): string[] {
	const fromContext = [
		...context.matchAll(/^_Avoid in Malay_: (.+)$/gm),
	].flatMap(([, list]) => list.split(","));
	const voice = brand.slice(brand.indexOf("### Malay voice"));
	const table = voice.slice(
		voice.indexOf("**Words**"),
		voice.indexOf("**Examples**"),
	);
	const fromBrand = [...table.matchAll(/^\|[^|]*\|([^|]*)\|$/gm)]
		.slice(2)
		.flatMap(([, list]) => list.split(","));
	return [
		...new Set(
			[...fromContext, ...fromBrand].map((w) => w.trim().toLowerCase()),
		),
	]
		.filter(Boolean)
		.sort();
}

/**
 * Phrases the brand uses that contain a word it otherwise avoids, each in the one sense the
 * documents allow. They're removed before the check, so the word itself stays checked everywhere
 * else ("nasihat kami", "Lihat slip gaji", "hutang anda" all fail).
 */
export const MALAY_ALLOWED_PHRASES: readonly RegExp[] = [
	// Income tax, PPZ's zakat, and income in its plain sense: not gross salary.
	/\b(?:cukai|zakat) pendapatan\b/giu,
	/\btiada pendapatan\b/giu,
	/\bke atas pendapatan\b/giu,
	// brand.md's disclaimer, and its line beside a projection.
	/\bbukan nasihat kewangan\b/giu,
	/\bbukan ramalan\b/giu,
	// BNM's measure (brand.md's example).
	/\bnisbah khidmat hutang\b/giu,
	// The person's own payslip, in Salary's notes; a breakdown is never a slip gaji.
	/\bslip gaji (?:\d{4} )?anda\b/giu,
	// The EPF account's name (CONTEXT.md), capitalised as a name.
	/\bAkaun Persaraan\b/gu,
	// KWSP's own name for its scheme for people who work for themselves (#321), the same in both
	// languages, and its page's address: not "saraan" for a salary.
	/\bi\u2060?-\u2060?Saraan\b/giu,
	// What isn't zakat (#651, approved copy): gifts named as themselves, not as donations.
	/\bSedekah, wakaf, fidyah dan kaffarah bukan zakat\b/gu,
	// "Make sure", not "pasti" with an ending.
	/\bpastikan\b/giu,
	// LHDN's term for chargeable income (#111): a tax term, not gross salary.
	/\bpendapatan bercukai\b/giu,
	// LHDN's term for aggregate income, in "Memahami pelepasan cukai" (#334, tax-relief-copy.md
	// "Notes for the builder", Atif's decision 7): what donations to approved bodies are measured
	// against, and the working's first step. A tax term, not gross salary.
	/\bpendapatan agregat\b/giu,
	// LHDN's term for total income, the step after donations in "Cara ia dikira" (#329): a tax
	// term, only as that row's whole label.
	/^Jumlah pendapatan$/gu,
	// brand.md's Malay label for what isn't law yet, and only the label: "Dicadangkan dalam
	// Belanjawan 2027, belum menjadi undang-undang" (brand.md, "Sources").
	/\bDicadangkan dalam Belanjawan \d{4}\b/u,
	// What Petawang is not, in /about's Malay (#111): "Not a score", "Not an adviser", and the
	// about text's "doesn't give advice, recommend products". This ticket's wording, pending
	// Atif's review (brand.md has these only in English).
	/\bBukan skor\b/gu,
	/\bBukan penasihat\b/gu,
	/\btidak memberi nasihat\b/giu,
	/\btidak mengesyorkan produk\b/giu,
	// What you own's own rate (#316, the approved copy §10.1 "Own rate help, no record"): Petawang
	// doesn't suggest a rate, said of itself, only as that sentence's start.
	/^Petawang tidak mencadangkan kadar\./gu,
	// "The information you need" in /about's Malay (#111): a relative clause about what the
	// reader looks for, not "anda perlu …" telling them what to do.
	/\byang anda perlukan\b/giu,
	// KWSP's framework, by its Malay name, in Your map's source note (#112): a title, capitalised.
	/\bKecukupan Pendapatan Persaraan\b/gu,
	// The Guides group's name in the header's More sections, "Panduan: Potongan" (#191, #217): the
	// group's, never one education page's (CONTEXT.md).
	/\bPanduan:/gu,
	// The same name alone, as the footer's Guides line's label (#224, copy §1 "Footer line"): only
	// as that whole string.
	/^Panduan$/gu,
	// "What is CCRIS?" (#224, the approved copy §7.1 and §14): CCRIS is "not a score" and has no
	// score of its own, said of the record, never of the person; each lender "makes its own
	// decision"; and whether each repayment was "on time", a fact the record holds.
	/\bbukan senarai hitam dan bukan skor\b/gu,
	/\bCCRIS tidak mempunyai skor: skor kredit\b/gu,
	/\bpemberi pinjaman membuat keputusan sendiri\b/gu,
	/\bdibuat tepat pada masanya\b/gu,
	// BNM's own Malay title for its guide to the hire-purchase change, cited on "Cara faedah
	// pinjaman dikira" (#225, copy §15's Sources, as the guide titles itself): a publication's name,
	// not one of Petawang's pages.
	/\bPanduan Pengguna tentang Akta Sewa Beli \(Pindaan\) 2026\b/gu,
	// The CCRIS explainer's link to the "Apa itu CCRIS?" guide on Commitments (#226, the approved
	// copy §7.1): "read the full guide", naming that one page, only as the link's whole text.
	/^Baca panduan penuh$/gu,
	// What you own's picker notes (#309, copy §9 "Guides link in every note"): "read more in the
	// Savings and investments guides", the Guides group by its name, never one page's (CONTEXT.md),
	// only as the link's whole text.
	/^Baca lebih lanjut dalam panduan Simpanan dan pelaburan$/gu,
	// Commitments (#218, the approved copy): "Not sure what you owe?", the reader's own doubt, not
	// a claim that a figure is exact; and "day-to-day spending", named as what isn't a commitment
	// (CONTEXT.md, Commitment).
	/\bTidak pasti apa yang anda berhutang\b/giu,
	/\bPerbelanjaan harian\b/giu,
	// Commitments (#222, the approved copy): "Not sure", the person's own answer to "Islamic or
	// conventional?", only as that whole option, never a claim about a figure.
	/^Tidak pasti$/gu,
	// Clear saved details' question (#223, commitments copy §11, the approved copy): the site's own
	// language and display settings, which stay, never the person's Details or Options.
	/\bTetapan bahasa dan paparan\b/gu,
	// Clear saved details' question names the Simulator's settings it clears (#315, the approved
	// copy §14 "Turut mengosongkan Harta anda dan tetapan Simulator", and §11's "Tetapan anda"): the
	// Simulator's own retirement age, salary increase and inflation, never Salary's Details or
	// Options. Only as the list's last item.
	/\bdan tetapan Simulator\./gu,
	// The Simulator's own settings card (#317, the approved copy §11 "Tetapan anda"): its retirement
	// age, salary increase and inflation, never Salary's Details or Options. Only as the card's whole
	// heading.
	/^Tetapan anda$/gu,
	// The DSR and NDI cards (#220, the approved copy, copy §8 and §9). BNM's own Malay term for NDI
	// in the FSR box (brand.md, checked on bnm.gov.my): the measure, never "Left after commitments".
	/\bpendapatan boleh guna bersih\b/giu,
	// The net income BNM and PIDM both use, named as theirs to say why take-home is the basis:
	// Petawang's own figure is still "gaji bersih".
	/\bBNM dan PIDM menggunakan pendapatan bersih\b/gu,
	// BNM's stress test's "times more likely to default": a lending term for a group of borrowers,
	// let through only as BNM's comparison, never about the person or the concern side (CR220-2).
	/\bkali lebih berkemungkinan gagal membayar\b/gu,
	// "Where to learn more" (#227, the approved copy §10): what AKPK, the Credit Counselling and
	// Debt Management Agency, counsels on, by the subject of its own name; never the person's
	// commitments.
	/\bpengurusan wang dan hutang\b/gu,
	// What EPF's Belanjawanku guides a person to spend, as BNM quotes it: the guide's figure, never
	// one of the person's commitments.
	/\bperbelanjaan yang digariskan oleh Belanjawanku KWSP\b/gu,
	// BNM's own Malay title for its 2011 release on the market value of motor vehicles, cited on
	// "Jenis simpanan dan pelaburan" (#308): a publication's name, where insurers give a value,
	// never Petawang advising anyone.
	/\bMemberikan Nasihat Mengenai Nilai Pasaran Kenderaan Bermotor\b/gu,
	// The SC's Shariah Advisory Council by its Malay name, on the same page (#308): the body that
	// publishes the list of Shariah-compliant securities, never anyone advising the reader.
	/\bMajlis Penasihat Syariah SC\b/gu,
	// What you own (#307, the approved copy §1 and §2): what's owed, set against what's owned, in
	// the Tools card's line and the page's intro, both "…barang milik anda, berbanding hutang anda";
	// never one of the person's commitments, which stay "komitmen". Owner question on #307: the
	// glossary's Malay for "What you owe" is "jumlah yang anda berhutang".
	/\bbarang milik anda, berbanding hutang anda\b/gu,
	// What you own's net worth card and What you owe (#312, the approved copy §3 and §6, used as
	// is): what's owed, against what's owned, and a loan's amount still owed, each only as its whole
	// phrase. The same owner question as above; the person's commitments stay "komitmen".
	/\btolak hutang anda RM\u00a0/gu,
	/^Hutang anda lebih daripada harta yang anda senaraikan\.$/gu,
	/\bpinjaman tanpa baki hutang tidak dikira\.$/gu,
	/^Hutang anda$/gu,
	/^Baki hutang tidak dimasukkan$/gu,
	/^Tiada hutang disenaraikan\. /gu,
	// What you own's measures (#313, the approved copy §7): BNM's two household ratios by name, a
	// measure of households' debt as BNM's Financial Stability Review counts it, as "nisbah khidmat
	// hutang" is ("mudah tunai" is BNM's own Malay for liquid, Jadual A.1); only as each row's whole
	// label.
	/^Aset kewangan (?:mudah tunai )?berbanding hutang$/gu,
	// In the ratios' place while a loan has no amount owed (#438, a draft): the loan's amount still
	// owed, "baki hutang", as §6 says it (the owner question above), only as the whole line.
	/^Tidak dipaparkan kerana baki hutang bagi \d+ pinjaman belum dimasukkan\.$/gu,
	// "How it's worked out" (#313, the approved copy §8): where what's owed comes from, the same
	// "hutang anda" and "baki hutang" as §3 and §6 (the owner question above), only as the whole
	// line.
	/^Hutang anda diambil daripada Komitmen: baki hutang setiap pinjaman dan kad\.(?: Bagi beli sekarang, bayar kemudian, ia ialah baki bayaran didarab dengan jumlah setiap bayaran\.)?$/gu,
	// The households' figures are "a reference, not a target" (#313, copy §7 as changed in the
	// review, PM313-5): "sasaran" only where it's denied, as "bukan ramalan" is, and only as the
	// line's last sentence.
	/\bSebagai rujukan, bukan sasaran\.$/gu,
	// A property or vehicle linked to its loan (#314, the approved copy §5 and §10.2): the loan's
	// amount still owed, "baki hutang", as §6 says it (the owner question above), only in brackets
	// at the end of "Milik anda selepas pinjaman: …" and of a loan's choice on the form; and the
	// draft lines for a loan with no amount owed given (§23), as §6's "Baki hutang tidak dimasukkan",
	// the row's as the line's last sentence (PM314-3).
	/\(baki hutang RM\u00a0[\d,]+\.\d{2}\)$/gu,
	/\(baki hutang tidak dimasukkan\)$/gu,
	/\bMasukkan baki hutangnya di sana untuk melihat milik anda selepas pinjaman\.$/gu,
	// "How it's worked out" on a linked loan (#314, a draft in §23): net worth counts the loan once,
	// under the page's own heading "Hutang anda" (§6, the owner question above), only as the line's
	// last words.
	/\bhanya mengira pinjaman itu sekali, di bawah "Hutang anda"\.$/gu,
];

/** Other forms of an avoided word that its endings don't reach: me-, di- and pe- forms. */
const MALAY_FORMS: Record<string, string> = {
	cadangan: "(?:men|di)?cadang(?:an|kan)?",
	"kami syorkan": "(?:menge|di)?syor(?:kan)?",
	// "Menasihati", "dinasihatkan", "penasihat" (#111).
	nasihat: "(?:me|di|pe)?nasihat(?:kan|i)?",
	// "Menyarankan", "sarankan", "saranan" as well as "disarankan" (RE111-1).
	disarankan: "(?:menyaran|disaran|saran)(?:kan|an)?",
};
const MALAY_ENDINGS = "(?:nya|lah|kan)?";

/**
 * The avoided Malay words (from `documentedMalayAvoids`) that `text` uses, as whole words with
 * Malay's common endings ("sasarannya", "terbaiklah"), case ignored, once the allowed phrases are
 * taken out.
 */
export function avoidedMalayWords(
	text: string,
	avoided: readonly string[],
	allowed: readonly RegExp[] = MALAY_ALLOWED_PHRASES,
): string[] {
	const rest = allowed.reduce(
		(left, phrase) => left.replace(phrase, " "),
		text,
	);
	return avoided.filter((word) => {
		const pattern = escapeRegExp(word).replace(/ /g, "[\\s-]+");
		const forms = MALAY_FORMS[word] ? `|${MALAY_FORMS[word]}` : "";
		return new RegExp(
			`(?<![\\p{L}\\p{N}])(?:${pattern}${MALAY_ENDINGS}${forms})(?![\\p{L}\\p{N}])`,
			"iu",
		).test(rest);
	});
}
