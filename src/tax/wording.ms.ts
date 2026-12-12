// Malay for each relief's name, hint and kinds (#325), from docs/research/tax-relief-copy.md §8
// (#298), written from the meaning (docs/brand.md, Malay voice) with CONTEXT.md's and LHDN's terms
// (pelepasan cukai, derma, Borang TP1). Typed as the English with every string widened (`Words`),
// so a Malay string that's missing fails `tsc`.

import type { Sen } from "../breakdown/money";
import { formatRinggit } from "../design-system/lib/money";
import type { Words } from "../site/language";
import type * as en from "./wording";

const ringgit = (sen: Sen) => formatRinggit(sen, { whole: true });

export const RELIEFS: Words<typeof en.RELIEFS> = {
	medical: {
		name: "Rawatan perubatan",
		hint: "Untuk anda, pasangan atau anak: penyakit serius, rawatan kesuburan, vaksinasi, pergigian, pemeriksaan dan kesihatan mental, serta masalah pembelajaran anak.",
	},
	parentsMedical: {
		name: "Penjagaan ibu bapa dan datuk nenek",
		hint: "Rawatan perubatan, keperluan khas dan kos penjaga. Wang sara hidup mereka tidak dikira.",
	},
	educationSelf: {
		name: "Yuran pengajian sendiri",
		hint: "Yuran pengajian anda sendiri di institusi atau badan yang diiktiraf.",
	},
	lifestyle: {
		name: "Buku, gajet dan internet",
		hint: "Buku, majalah dan akhbar, komputer, telefon pintar atau tablet untuk kegunaan sendiri, internet atas nama anda, dan kursus peningkatan diri. Untuk anda, pasangan atau anak.",
	},
	sports: {
		name: "Sukan",
		hint: "Peralatan, sewa kemudahan, yuran pertandingan, dan yuran gimnasium atau latihan. Untuk anda, pasangan, anak atau ibu bapa.",
	},
	childcareTaskaTadika: {
		name: "Asuhan anak",
		hint: "Yuran di TASKA atau TADIKA berdaftar bagi anak berumur 6 tahun dan ke bawah.",
	},
	childcareWithCareCentres: {
		name: "Asuhan anak",
		hint: "Yuran di TASKA atau TADIKA berdaftar bagi anak berumur 6 tahun dan ke bawah, atau di pusat jagaan berdaftar bagi anak berumur 12 tahun dan ke bawah.",
	},
	lifeInsuranceSelfSpouse: {
		name: "Insurans hayat atau takaful keluarga",
		hint: "Premium untuk anda atau pasangan, bagi polisi yang tiada dalam Komitmen.",
	},
	lifeInsuranceWithChild: {
		name: "Insurans hayat atau takaful keluarga",
		hint: "Premium untuk anda, pasangan atau anak, bagi polisi yang tiada dalam Komitmen.",
	},
	educationMedicalInsurance: {
		name: "Insurans perubatan atau pendidikan",
		hint: "Premium untuk anda, pasangan atau anak, bagi polisi yang tiada dalam Komitmen. Bagi rider perubatan, hanya premium rider yang dikira.",
	},
	sspn: {
		name: "Simpanan SSPN",
		hint: "Simpanan pada tahun itu tolak pengeluaran, untuk anak anda sendiri. Pengeluaran untuk pengajian tinggi anak tidak mengurangkannya.",
		note: "Hadnya sama walau berapa ramai anak. Pasangan suami isteri yang ditaksir berasingan: hanya seorang boleh menuntutnya.",
	},
	prsDeferredAnnuity: {
		name: "Skim Persaraan Swasta (PRS)",
		hint: "Caruman kepada PRS, dan premium anuiti tertangguh.",
	},
	voluntaryEpf: {
		name: "Caruman sukarela KWSP",
		hint: (f) =>
			`Berkongsi had ${ringgit(f.cap)} pelepasan KWSP dengan caruman KWSP daripada gaji anda. Selebihnya boleh menggunakan had ${ringgit(f.overflowCap)} insurans hayat.`,
	},
	donations: {
		name: "Derma",
		hint: "Wang yang diberi kepada badan yang diluluskan LHDN, atau kepada kerajaan. Hanya dikira semasa anda mengisi borang cukai.",
		note: "Wang yang diberi kepada individu, atau kepada tabung yang tidak diluluskan LHDN, tidak dikira. Simpan resit rasmi.",
	},
	disabledSelf: {
		name: "Anda orang kurang upaya (OKU) berdaftar",
		hint: "Berdaftar dengan Jabatan Kebajikan Masyarakat (JKM). Tambahan kepada pelepasan untuk diri sendiri.",
		answer: "Ya, saya berdaftar",
	},
	disabledSpouse: {
		name: "Pasangan anda orang kurang upaya (OKU) berdaftar",
		hint: "Hanya jika pelepasan pasangan dibenarkan: pasangan tiada pendapatan, atau anda ditaksir bersama.",
		answer: "Ya, berdaftar",
	},
	supportingEquipment: {
		name: "Peralatan sokongan untuk ahli keluarga OKU",
		hint: "Peralatan sokongan asas untuk anda, pasangan, anak atau ibu bapa yang kurang upaya.",
	},
	breastfeeding: {
		name: "Peralatan penyusuan susu ibu",
		hint: "Untuk ibu yang bekerja dengan anak berumur 2 tahun dan ke bawah. Tidak boleh dituntut pada tahun selepas tuntutan sebelumnya.",
	},
	evCompost: {
		name: "Pengecas EV atau mesin kompos",
		hint: "Membeli, memasang, menyewa atau melanggan kemudahan pengecasan EV di rumah, atau membeli mesin kompos sisa makanan isi rumah.",
		note: "Mesin kompos boleh dituntut pada satu tahun sahaja sepanjang tempoh pelepasan ini.",
	},
	evCompostGrinderCctv: {
		name: "Pengecas EV, mesin kompos, pengisar sisa makanan atau CCTV rumah",
		hint: "Membeli, memasang, menyewa atau melanggan kemudahan pengecasan EV di rumah, atau membeli mesin kompos atau pengisar sisa makanan isi rumah, atau CCTV rumah.",
		note: "Mesin kompos, pengisar atau CCTV boleh dituntut pada satu tahun sahaja sepanjang tempoh pelepasan ini.",
	},
	tourismAdmission: {
		name: "Tarikan pelancongan dan acara kebudayaan",
		hint: (f) =>
			`Bayaran masuk ke tarikan pelancongan, dan tiket acara kebudayaan atau kesenian. Bagi tahun ${f.year} sahaja.`,
	},
	alimony: {
		name: "Alimoni kepada bekas isteri",
		hint: (f) => `Berkongsi had ${ringgit(f.cap)} dengan pelepasan pasangan.`,
	},
};

export const KINDS: Words<typeof en.KINDS> = {
	seriousDisease: "Penyakit serius",
	fertility: "Rawatan kesuburan, bagi pasangan berkahwin",
	vaccination: (cap) => `Vaksinasi, sehingga ${ringgit(cap)}`,
	dental: (cap) =>
		`Pemeriksaan dan rawatan pergigian, sehingga ${ringgit(cap)}`,
	checkupMentalHealthTests: (cap) =>
		`Pemeriksaan penuh, kesihatan mental, ujian pengesanan penyakit dan kit ujian kendiri, sehingga ${ringgit(cap)}`,
	learningDisabilityChild: (cap) =>
		`Masalah pembelajaran anak berumur 18 tahun dan ke bawah: diagnosis, intervensi awal atau terapi, sehingga ${ringgit(cap)}`,
	parentsCare: "Rawatan, keperluan khas atau penjaga",
	parentsFullCheckupVaccination: (cap) =>
		`Pemeriksaan penuh atau vaksinasi, sehingga ${ringgit(cap)}`,
	courseLawTechnical:
		"Kursus hingga peringkat ijazah dalam bidang undang-\u2060undang, perakaunan, kewangan Islam, teknikal, vokasional, industri, sains atau teknologi",
	coursePostgraduate: "Ijazah sarjana atau doktor falsafah, apa-\u2060apa bidang",
	upskilling: (cap) =>
		`Kursus peningkatan kemahiran yang diiktiraf oleh Jabatan Pembangunan Kemahiran, sehingga ${ringgit(cap)}`,
};

export const DONATION_CHOICES: Words<typeof en.DONATION_CHOICES> = {
	approvedBody: (percent) =>
		`Kepada badan yang diluluskan LHDN (sehingga ${percent}% daripada gaji setahun)`,
	government: "Kepada kerajaan atau pihak berkuasa tempatan (tiada had)",
};
