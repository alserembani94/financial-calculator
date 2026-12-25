// Malay words for the site's own words (the footer, the header and its menu, Change display, the
// design system's labels, React Aria's words, not-found, source titles) (#105, #110). Drafted with
// CONTEXT.md's Malay terms and docs/brand.md's Malay voice, reviewed by Atif and launched in #114 (9 December 2026). Each export is typed as its English one
// with every string widened (`Words`), so a Malay string that's missing, or a function with other
// arguments, fails `tsc`. Scheme names use the Malay acronyms (KWSP, PERKESO, SIP; PCB is the same).

import type { ReactNode } from "react";
import type { SourceId, Year } from "#/breakdown";
import { dotList, formatDate, type Words } from "#/site/language";
import type * as en from "./wording";

/** "a, b, c dan d": names in a Malay list, with what goes between them. */
function danList(items: readonly ReactNode[]): ReactNode[] {
	return items.flatMap((item, i) =>
		i === 0 ? [item] : [i === items.length - 1 ? " dan " : ", ", item],
	);
}

export const FOOTER: Words<typeof en.FOOTER> = {
	// The Guides' name, "Panduan" (#191, copy §1): the group's, never one page's (CONTEXT.md).
	nav: "Panduan",
	links: {
		epf: "KWSP",
		socso: "PERKESO",
		eis: "SIP",
		pcb: "PCB",
		// Copy §1 `footer.deductions` (draft, #334).
		reliefs: "pelepasan cukai",
	},
	deductions: (links) => ["Potongan: ", ...danList(links), "."],
	loans: (links) => ["Pinjaman dan kredit: ", ...dotList(links)],
	// Copy §1 "Footer line" (#308).
	savings: (links) => ["Simpanan dan pelaburan: ", ...dotList(links)],
	about: "Tentang Petawang dan cara pengiraannya",
	/** The brand's Malay footer disclaimer, word for word (docs/brand.md, "Standard wording in Malay"). */
	disclaimer:
		"Petawang memberikan anggaran berdasarkan peraturan dan penanda aras awam, untuk membantu anda memahami wang anda. Ini bukan nasihat kewangan, dan anggarannya hanya berdasarkan maklumat yang anda masukkan. Semak angka penting dengan sumber rasmi.",
};

export const DISPLAY: Words<typeof en.DISPLAY> = {
	button: "Tukar paparan",
	title: "Paparan",
	appearance: "Tema",
	motion: "Gerakan",
	themes: { device: "Ikut peranti", light: "Cerah", dark: "Gelap" },
	motions: {
		device: "Ikut peranti",
		reduced: "Kurang gerakan",
		full: "Gerakan penuh",
	},
	short: {
		themes: { device: "Peranti", light: "Cerah", dark: "Gelap" },
		motions: { device: "Peranti", reduced: "Kurang", full: "Penuh" },
	},
};

export const NAV: Words<typeof en.NAV> = {
	name: "Halaman",
	// "Menu" is the standard Malay word too (allowed in the identical-string test).
	menu: "Menu",
	salary: "Gaji",
	tools: "Alatan",
	// Drafts (#586).
	"pay-changes": "Perubahan gaji",
	commitments: "Komitmen",
	"tax-relief": "Pelepasan cukai",
	"what-you-own": "Harta anda",
	// "Simulator" in both languages (copy §15, Q5): Kamus Dewan lists it.
	simulator: "Simulator",
	map: "Peta anda",
	articles: "Artikel",
	about: "Tentang",
	more: "Lagi",
	guidesDeductions: "Panduan: Potongan",
	guidesLoans: "Panduan: Pinjaman dan kredit",
	// Copy §1 "More: new guides section" (#308).
	guidesSavings: "Panduan: Simpanan dan pelaburan",
	petawang: "Petawang",
	reliefs: "Memahami pelepasan cukai",
	ccris: "Apa itu CCRIS?",
	interest: "Cara faedah pinjaman dikira",
	"savings-and-investments": "Jenis simpanan dan pelaburan",
	// Drafts (#321), written from the meaning.
	"check-a-firm": "Cara menyemak syarikat atau skim",
	"epf-accounts": "Akaun KWSP anda",
	lines: {
		salary: "Gaji bersih anda dan setiap potongannya",
		"pay-changes":
			"Kesan kenaikan gaji, bonus atau kerja baharu pada gaji anda",
		commitments: "Pinjaman dan bayaran bulanan lain berbanding gaji bersih",
		"tax-relief":
			"Pelepasan cukai anda berbanding setiap had, dan anggaran bayaran balik",
		"what-you-own":
			"Simpanan, pelaburan dan barang milik anda, berbanding hutang anda",
		simulator: "Cuba umur persaraan berbeza dengan angka anda sendiri",
		map: "Angka anda daripada halaman lain, dalam satu skrin",
		articles: "Perubahan terkini dan kesannya pada angka anda",
		about: "Cara Petawang mengira",
		ccris: "Rekod pinjaman Bank Negara Malaysia",
		interest: "Atas baki atau kadar rata",
		// Draft (#308), written from the meaning.
		"savings-and-investments":
			"Apa itu setiap jenis dan siapa yang mengawal selianya",
		// Drafts (#321), written from the meaning.
		"check-a-firm": "Daftar awam dan apa yang ditunjukkan oleh setiap daftar",
		"epf-accounts":
			"Persaraan, Sejahtera dan Fleksibel, serta perubahan pada umur 55",
		epf: "Simpanan persaraan yang dicarum oleh anda dan majikan",
		socso: "Perlindungan jika anda cedera semasa bekerja atau hilang upaya",
		eis: "Perlindungan jika anda kehilangan pekerjaan",
		pcb: "Cukai pendapatan yang dipotong daripada gaji setiap bulan",
		reliefs: "Pelepasan, rebat dan derma, dan bila setiap satu dituntut",
	},
	language: "Bahasa",
	thisPage: "(halaman ini)",
	hasThisPage: "Halaman ini ada dalam senarai ini",
	thisSection: "(bahagian ini)",
	hasThisSection: "Bahagian yang memuatkan halaman ini ada dalam senarai ini",
	// "Edit" (Kamus Dewan: edit, mengedit), not "Ubah butiran": with "Ubah" the phone header was
	// one row only from 360px exactly, with no room for text that renders wider (#110).
	edit: "Edit butiran",
	add: "Isi butiran",
};

/** A field's name inside a sentence: "Anak bawah 18 tahun" as "anak bawah 18 tahun", but "KWSP" kept. */
const midSentence = (name: string) =>
	/^\p{Lu}\p{Ll}/u.test(name)
		? name.charAt(0).toLocaleLowerCase("ms") + name.slice(1)
		: name;

export const READING: Words<typeof en.READING> = {
	sources: "Sumber",
	updated: (iso) => `Halaman dikemas kini ${formatDate(iso, "ms")}.`,
};

export const CONTROLS: Words<typeof en.CONTROLS> = {
	close: "Tutup",
	pending: "Sedang diproses",
	choose: "Pilih satu",
	newTab: "(dibuka dalam tab baharu)",
	increase: (field) => `Tambahkan ${midSentence(field)}`,
	decrease: (field) => `Kurangkan ${midSentence(field)}`,
	source: "Sumber",
	checked: "Disemak",
	underShare: (smallest) => `bawah ${smallest}`,
};

export const NOT_FOUND: Words<typeof en.NOT_FOUND> = {
	heading: "Halaman tidak dijumpai",
	message: "Tiada halaman di alamat ini.",
	link: "Pergi ke halaman Gaji",
};

export const ERROR_PAGE: Words<typeof en.ERROR_PAGE> = {
	heading: "Halaman ini tidak berfungsi",
	message:
		"Sila muat semula halaman untuk cuba lagi. Butiran yang disimpan pada peranti ini tidak berubah.",
	reload: "Muat semula halaman",
	again:
		"Jika masih berlaku, kosongkan butiran yang disimpan. Selepas itu, masukkan butiran anda semula.",
};

export const HOME: Words<typeof en.HOME> = { link: NOT_FOUND.link };

// The languages' own names, the same in every language (wording.ts).
export const LANGUAGE_NAMES: Words<typeof en.LANGUAGE_NAMES> = {
	en: { name: "English", short: "EN" },
	ms: { name: "Bahasa Melayu", short: "BM" },
};

const SOURCE_TITLES: Record<SourceId, (year: Year) => string> = {
	epf: () => "Kadar caruman Jadual Ketiga, mulai 1 Oktober 2025",
	perkeso: () => "Jadual caruman PERKESO (Akta 4) dan SIP (Akta 800)",
	lhdn: (year) => `Spesifikasi PCB bagi tahun ${year}`,
	ppz: () => "Zakat pendapatan dan nisab tahunan",
};

export const sourceTitle: Words<typeof en.sourceTitle> = (id, year) =>
	SOURCE_TITLES[id](year);

const SOURCE_PUBLISHERS: Record<SourceId, string> = {
	epf: "KWSP",
	perkeso: "PERKESO",
	lhdn: "LHDN",
	ppz: "PPZ",
};

export const sourcePublisher: Words<typeof en.sourcePublisher> = (id) =>
	SOURCE_PUBLISHERS[id];

/**
 * React Aria's own words in Malay, in the shape of the English table (`REACT_ARIA` in wording.ts),
 * which is the shape React Aria reads. Every package the English table has is required here, as
 * React Aria throws for one that's missing. The stepper names come from this module's `CONTROLS`.
 */
export const REACT_ARIA: Words<typeof en.REACT_ARIA> = {
	"react-aria-components": { selectPlaceholder: CONTROLS.choose },
	"@react-aria/overlays": { dismiss: "Tutup" },
	"@react-aria/menu": {
		longPressMessage:
			"Tekan lama atau tekan Alt + Anak Panah Bawah untuk membuka menu",
	},
	"@react-aria/spinbutton": { Empty: "Kosong" },
	"@react-aria/numberfield": {
		numberField: "Medan nombor",
		increase: ({ fieldLabel }) => CONTROLS.increase(fieldLabel),
		decrease: ({ fieldLabel }) => CONTROLS.decrease(fieldLabel),
	},
};
