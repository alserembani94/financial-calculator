// PROTOTYPE (#408), throwaway. Draft copy in English and Malay; the Malay gets the specialist
// pass in the build. Figures are made up for the example person.
import type { TileId } from "./engine";

export type Lang = "en" | "ms";

export const TILE_TITLE: Record<TileId, Record<Lang, string>> = {
	left: { en: "Left after commitments", ms: "Baki selepas komitmen" },
	takehome: { en: "Take-home", ms: "Gaji bersih" },
	buffer: { en: "Safety buffer", ms: "Simpanan kecemasan" },
	retire: { en: "EPF retirement savings", ms: "Simpanan persaraan KWSP" },
	owe: { en: "What you owe", ms: "Jumlah yang anda berhutang" },
	networth: { en: "Net worth", ms: "Nilai bersih" },
	tax: { en: "Tax relief this year", ms: "Pelepasan cukai tahun ini" },
};

export const TILE_PAGE: Record<TileId, Record<Lang, string>> = {
	left: { en: "Commitments", ms: "Komitmen" },
	takehome: { en: "Salary", ms: "Gaji" },
	buffer: { en: "What you own", ms: "Apa yang anda miliki" },
	retire: { en: "Simulator", ms: "Simulator" },
	owe: { en: "Commitments", ms: "Komitmen" },
	networth: { en: "What you own", ms: "Apa yang anda miliki" },
	tax: { en: "Tax relief", ms: "Pelepasan cukai" },
};

export const W = {
	en: {
		title: "Your map",
		intro:
			"Everything you've added on each page, side by side. Each figure stands on its own; none of them adds up to a score.",
		arrange: "Arrange tiles",
		done: "Done",
		reset: "Back to the usual order",
		hidden: "Hidden tiles",
		noneHidden: "No hidden tiles yet.",
		addBack: "Add back",
		earlier: "Move earlier",
		later: "Move later",
		size: "Change size",
		hide: "Hide",
		resize: "Drag to resize",
		dropsHere: "Drops here",
		options: "Tile options",
		dropToHide: "Drop here to hide",
		trayHint: "Drag a tile here to hide it, or drag one out to bring it back.",
		stillHidden: (x: string) => `${x} stays hidden.`,
		selectFirst: "Select a tile to move it, change its size or hide it.",
		arrangeHelpDesk:
			"Drag a tile to move it, or drag its corner to resize. With a keyboard: Tab to a tile, Space to pick it up, arrow keys to move, Space to drop, Escape to cancel.",
		arrangeHelpPhone:
			"Press and hold a tile, then drag it. Or use the ⋯ button on a tile.",
		picked: (t: string) =>
			`${t} picked up. Use the arrow keys to move it, Space to drop, Escape to cancel.`,
		dropped: (t: string) => `${t} dropped.`,
		cancelled: (t: string) => `Move cancelled. ${t} is back where it was.`,
		where: (t: string, r: number, c: number, s: string) =>
			`${t}, row ${r} column ${c}, size ${s}`,
		hiddenSaid: (t: string) => `${t} hidden. It's in Hidden tiles.`,
		addedSaid: (t: string) => `${t} added back at the end.`,
		resetSaid: "Tiles are back in the usual order.",
		sizes: {
			"1x1": "small",
			"2x1": "wide",
			"2x2": "large",
			"4x1": "full width",
			"3x1": "full width",
		} as Record<string, string>,
		phoneSize: { "1x1": "S", "2x1": "M", "2x2": "L" } as Record<string, string>,
		opens: (p: string) => `Opens ${p}`,
		welcomeTitle: "Your map brings together what you add on each page",
		welcomeBody: "Start with Salary. Then these appear here as you add more:",
		startSalary: "Start with Salary",
		unsaved:
			"These figures come from a link and aren't saved on this device yet.",
		save: "Save",
		discard: "Discard",
		about: "About you: 32, single, no children. Rules for 2026.",
		edit: "Edit",
		// tile copy
		perMonth: "a month",
		dsr: "Debt service ratio (DSR)",
		dsrOf: "of your gross salary goes to loans",
		bnmLine: "BNM 60%",
		ndi: "Net disposable income (NDI): RM 2,762.30 a month",
		addCommit: "Add commitments to see what's left",
		takeLine: "From RM 6,000.00 gross, after EPF, SOCSO, EIS and PCB",
		bufferMonths: "Covers about 6.7 months of your commitments",
		bufferFrom: "Money you can use now, in What you own",
		addOwn: "Add what you own to see this",
		retireNow: "In Persaraan now",
		retireAt60: "RM 612,400 at 60, at the rates you set",
		retireBasic: "Basic Savings at 60: RM 270,000 (KWSP, 2026)",
		oweLine: "Across 2 loans",
		nwLine: "What you own minus what you owe",
		nwNoEpf: "Without EPF: RM 16,600",
		taxUsed: "Relief used so far",
		taxRefund: "Possible refund about RM 620",
		taxRoom: "3 relief types still have room",
		taxEmpty: "No reliefs added yet",
		seePage: (p: string) => `See ${p}`,
	},
	ms: {
		title: "Peta anda",
		intro:
			"Semua yang anda masukkan di setiap halaman, diletakkan bersebelahan. Setiap angka berdiri sendiri; tiada yang dijumlahkan menjadi skor.",
		arrange: "Susun kad",
		done: "Siap",
		reset: "Kembali ke susunan asal",
		hidden: "Kad yang disembunyikan",
		noneHidden:
			"Tiada kad yang disembunyikan. Sembunyikan kad untuk menyimpannya di sini.",
		addBack: "Tambah semula",
		earlier: "Alih ke depan",
		later: "Alih ke belakang",
		size: "Tukar saiz",
		hide: "Sembunyi",
		resize: "Seret untuk ubah saiz",
		dropsHere: "Diletakkan di sini",
		options: "Pilihan kad",
		dropToHide: "Lepaskan di sini untuk menyembunyikannya",
		trayHint:
			"Seret kad ke sini untuk menyembunyikannya, atau seret keluar untuk memaparkannya semula.",
		stillHidden: (x: string) => `${x} kekal disembunyikan.`,
		selectFirst:
			"Pilih kad untuk mengalih, menukar saiz atau menyembunyikannya.",
		arrangeHelpDesk:
			"Seret kad untuk mengalihkannya, atau seret pada sudutnya untuk mengubah saiz. Dengan papan kekunci: tekan Tab ke kad, Space untuk mengangkatnya, kekunci anak panah untuk mengalih, Space untuk meletakkannya, Escape untuk batal.",
		arrangeHelpPhone:
			"Tekan dan tahan kad, kemudian seret. Atau gunakan butang ⋯ pada kad.",
		picked: (t: string) =>
			`${t} diangkat. Gunakan kekunci anak panah untuk mengalih, Space untuk meletakkan, Escape untuk batal.`,
		dropped: (t: string) => `${t} diletakkan.`,
		cancelled: (t: string) => `Alihan dibatalkan. ${t} kembali ke tempat asal.`,
		where: (t: string, r: number, c: number, s: string) =>
			`${t}, baris ${r} lajur ${c}, saiz ${s}`,
		hiddenSaid: (t: string) =>
			`${t} disembunyikan. Kad ini ada dalam senarai Kad yang disembunyikan.`,
		addedSaid: (t: string) => `${t} ditambah semula di hujung.`,
		resetSaid: "Kad kembali ke susunan asal.",
		sizes: {
			"1x1": "kecil",
			"2x1": "lebar",
			"2x2": "besar",
			"4x1": "selebar halaman",
			"3x1": "selebar halaman",
		} as Record<string, string>,
		phoneSize: { "1x1": "S", "2x1": "M", "2x2": "L" } as Record<string, string>,
		opens: (p: string) => `Buka ${p}`,
		welcomeTitle:
			"Peta anda menghimpunkan apa yang anda masukkan di setiap halaman",
		welcomeBody:
			"Mulakan dengan Gaji. Perkara ini akan muncul di sini apabila anda menambah butiran:",
		startSalary: "Mulakan dengan Gaji",
		unsaved:
			"Angka ini datang daripada pautan dan belum disimpan pada peranti ini.",
		save: "Simpan",
		discard: "Buang",
		about: "Tentang anda: 32 tahun, bujang, tiada anak. Peraturan 2026.",
		edit: "Ubah",
		perMonth: "sebulan",
		dsr: "Nisbah khidmat hutang (DSR)",
		dsrOf: "daripada gaji kasar anda untuk bayaran pinjaman",
		bnmLine: "BNM 60%",
		ndi: "Pendapatan boleh guna bersih (NDI): RM 2,762.30 sebulan",
		addCommit: "Tambah komitmen untuk melihat bakinya",
		takeLine:
			"Daripada gaji kasar RM 6,000.00, selepas KWSP, PERKESO, SIP dan PCB",
		bufferMonths: "Cukup untuk lebih kurang 6.7 bulan komitmen anda",
		bufferFrom:
			"Wang yang boleh digunakan sekarang, dalam Apa yang anda miliki",
		addOwn: "Tambah apa yang anda miliki untuk melihat angka ini",
		retireNow: "Dalam Akaun Persaraan sekarang",
		retireAt60: "RM 612,400 pada umur 60, mengikut kadar yang anda tetapkan",
		retireBasic: "Simpanan Asas pada umur 60: RM 270,000 (KWSP, 2026)",
		oweLine: "Bagi 2 pinjaman",
		nwLine: "Apa yang anda miliki tolak apa yang anda berhutang",
		nwNoEpf: "Tanpa KWSP: RM 16,600",
		taxUsed: "Pelepasan yang telah digunakan",
		taxRefund: "Anggaran bayaran balik lebih kurang RM 620",
		taxRoom: "3 jenis pelepasan masih ada baki",
		taxEmpty: "Belum ada pelepasan ditambah",
		seePage: (p: string) => `Lihat ${p}`,
	},
} as const;
