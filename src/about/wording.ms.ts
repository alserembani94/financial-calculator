// Malay words for /about (#105, #111), drafted with CONTEXT.md's Malay terms and docs/brand.md's
// Malay voice reviewed by Atif and launched in #114 (9 December 2026). Each export is typed as its English one with every string widened
// (`Words`), so a Malay string that's missing, or a function with other arguments, fails `tsc`.
// The brand's lines (the about text, what Petawang is not, the privacy line) are brand.md's
// Malay. Who's behind Petawang is the owner's own words in each language, in ./who.ts.

import { LATEST_YEAR, yearFacts } from "#/breakdown";
import { formatRinggit } from "#/design-system";
import { ATTRIBUTION, CLAUDE_LABELS as CLAUDE } from "#/seo/pages";
import { OG_TITLES_MS } from "#/seo/titles";
import { formatDate, type Words } from "#/site/language";
import { GOLDEN_CASES } from "./golden";
import type * as en from "./wording";

/** A count as people read it: 4,169, as in English. */
const count = (n: number) => new Intl.NumberFormat("ms-MY").format(n);
const { epfRoundsUpAbove } = yearFacts(LATEST_YEAR);

export const ABOUT_TEXT: Words<typeof en.ABOUT_TEXT> = {
	sections: {
		what: "Apa itu Petawang",
		who: "Siapa di sebalik Petawang",
		isNot: "Batasan Petawang",
		how: "Cara angka dikira",
		data: "Data anda",
		tool: "Alat pengiraan",
		reuse: "Menggunakan semula peraturan dan teks",
		pages: "Halaman Petawang",
	},
	placeholder: {
		title: "Ruang letak: kata-\u2060kata pemilik di sini",
		body: "Siapa yang membuat Petawang, dan cara menghubunginya, akan ditulis di sini oleh pemilik. Tiada apa-\u2060apa dalam bahagian ini yang ditulis bagi pihaknya.",
	},
	contact: "Hubungi: ",
	profile: "Lebih lanjut tentang pembuatnya: ",
	how: {
		sourcesHeading: "Sumber peraturan",
		sources: `Peraturan setiap skim diambil daripada dokumen penerbitnya sendiri. Berikut sumber peraturan tahun ${LATEST_YEAR}, berserta tarikh Petawang terakhir menyemaknya.`,
		lawHeading: "Hanya yang sudah menjadi undang-\u2060undang",
		law: "Petawang hanya menggunakan peraturan yang sudah menjadi undang-\u2060undang. Perubahan yang diumumkan, seperti dalam Belanjawan, boleh ditunjukkan di halaman sebagai maklumat, dengan label belum menjadi undang-\u2060undang, dan tidak digunakan dalam sebarang angka.",
		roundingHeading: "Sen penuh, dibundarkan seperti yang diterbitkan",
		rounding: [
			"Setiap jumlah dikira dalam sen penuh, jadi tiada pecahan sen yang terlebih atau terkurang sepanjang pengiraan.",
			"KWSP, PERKESO dan SIP diambil daripada jadual caruman penerbitnya, dibundarkan seperti dalam jadual itu.",
			`Bagi gaji melebihi ${formatRinggit(epfRoundsUpAbove)}, KWSP ialah satu kadar daripada gaji, dan jumlahnya dibundarkan ke atas kepada ringgit berikutnya seperti yang dinyatakan dalam Jadual Ketiga. Jadual itu tidak menyatakan cara jumlah itu dibahagikan, jadi slip gaji anda mungkin berbeza sehingga ${formatRinggit(100)}.`,
			"PCB mengikut spesifikasi LHDN, bagi gaji yang sama setiap bulan. Kaedah LHDN sendiri mengira semula setiap bulan daripada gaji setakat ini, jadi PCB dalam slip gaji anda boleh berbeza.",
		],
		rulesFile: [
			"Setiap kaedah diterangkan sepenuhnya dalam ",
			"fail peraturan",
			".",
		],
		checkedHeading: "Disemak dengan kes yang telah dikira",
		checked: `Kalkulator ini diuji dengan ${count(GOLDEN_CASES)} kes yang dikira secara berasingan daripada peraturan terbitan yang sama. Setiap jumlah mesti sama hingga ke sen.`,
		assumptionsHeading: "Andaian di sebalik setiap angka",
	},
	data: [
		"Halaman Gaji menyimpan butiran anda dalam pelayar ini, supaya ia masih ada apabila anda kembali, sehingga anda mengosongkannya.",
		"Tiada akaun dan tiada analitik, dan halaman ini tidak memuatkan apa-\u2060apa daripada laman lain: fon pun milik Petawang sendiri.",
	],
	tool: {
		what: "Pembantu AI boleh menggunakan alat pengiraan Petawang untuk mengira pecahan gaji, dengan peraturan yang sama seperti halaman Gaji.",
		sends:
			"Jika anda meminta pembantu AI menggunakannya, angka yang anda berikan kepada pembantu itu akan dihantar kepada Petawang. Petawang mengira pecahan gaji, menghantarnya kembali dan tidak menyimpan apa-\u2060apa: tiada rekod angka itu, tiada log, tiada akaun.",
		host: "Petawang dihoskan di Cloudflare, jadi setiap permintaan melalui Cloudflare, sama seperti setiap halaman Petawang.",
		provider:
			"Syarikat yang menyediakan pembantu AI itu boleh menyimpan perbualan anda, termasuk angka itu, mengikut termanya sendiri. Petawang tidak dapat mengubahnya.",
		pages:
			"Apa yang anda masukkan di halaman Petawang sendiri pula kekal pada peranti anda dan tidak dihantar ke mana-\u2060mana.",
		addHeading: "Cara menambahkannya pada Claude",
		addIntro: "Alat ini tidak memerlukan log masuk ke Petawang. Dalam Claude:",
		steps: [
			`Buka "${CLAUDE.settings}", kemudian "${CLAUDE.connectors}".`,
			`Pilih "${CLAUDE.addConnector}".`,
			"Berikan nama, contohnya Petawang, dan masukkan alamat ini: ",
		],
		plans:
			"Bagi pelan Team atau Enterprise, mungkin pemilik organisasi yang perlu menambahkannya.",
	},
	reuse: {
		licence: [
			"Fail peraturan, ",
			"/rules.json",
			", rumusan di ",
			"/llms.txt",
			" dan teks halaman penerangan dikongsi di bawah ",
			"CC BY 4.0",
			". Anda boleh menyalin dan mengadaptasinya, termasuk untuk tujuan komersial.",
		],
		law: "Peraturan berkanun adalah milik penerbitnya (KWSP, PERKESO, LHDN). Lesen ini meliputi cara Petawang mengumpul dan menulisnya, bukan undang-\u2060undang itu sendiri.",
		credit: `Untuk memberi kredit, namakan "${ATTRIBUTION}", pautkan lesen, dan nyatakan jika anda mengubah apa-\u2060apa.`,
	},
	updated: (iso) => `Halaman dikemas kini ${formatDate(iso, "ms")}.`,
};

/** brand.md's "What Petawang is not", in Malay. */
export const IS_NOT: Words<typeof en.IS_NOT> = [
	[
		"Bukan penasihat.",
		"Ia menerangkan dan membandingkan, tetapi tidak memberitahu anda apa yang perlu dibuat.",
	],
	[
		"Bukan bank atau laman perbandingan produk.",
		"Ia tidak bersambung dengan akaun, dan ia tidak menyenaraikan atau menilai dana, kad, pinjaman atau insurans.",
	],
	[
		"Bukan skor.",
		"Ia tidak menilai kewangan seseorang dengan satu angka. Setiap ukuran mendapat isyaratnya sendiri.",
	],
	[
		"Bukan pengumpul data.",
		"Semua yang dimasukkan kekal pada peranti pengguna.",
	],
];

/** brand.md's long about text in Malay, without the name's explanation (brand.md, "Tagline"). */
export const LONG_ABOUT: Words<typeof en.LONG_ABOUT> =
	"Petawang ialah aplikasi web percuma untuk sesiapa yang baru mengenali kewangan peribadi di Malaysia. Maklumat yang anda perlukan terbuka kepada umum, tetapi ia tersebar di KWSP, LHDN, PERKESO, Bank Negara Malaysia, DOSM dan lain-\u2060lain. Petawang menghimpunkannya. Masukkan gaji anda dan lihat pecahan gaji. Tambah komitmen dan pelaburan anda, dan lihat bagaimana setiap ukuran dibandingkan dengan penanda aras yang diterbitkan, berserta sumber dan tarikhnya. Petawang tidak memberi nasihat, tidak mengesyorkan produk dan tidak mengambil yuran rujukan, dan ia tidak menghantar angka anda ke mana-\u2060mana: ia kekal pada peranti anda.";

/** brand.md's Malay privacy line ("Baris privasi"), word for word. */
export const PRIVACY_LINE: Words<typeof en.PRIVACY_LINE> =
	"Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-\u2060mana.";

/**
 * Each page's name as /about shows it (its heading, and the list of pages): the Malay pages'
 * titles (#113), as English /about shows the English ones.
 */
export const OG_TITLES: Words<typeof en.OG_TITLES> = OG_TITLES_MS;
