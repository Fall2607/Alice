export interface CutiTypeConfig {
  readonly value: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly category: "tahunan" | "khusus";
  readonly quotaCalendarDays: number | null;
  readonly description: string;
}

export const CUTI_TYPE_CONFIGS: readonly CutiTypeConfig[] = [
  {
    value: "Tahunan",
    label: "Cuti Tahunan",
    shortLabel: "Cuti Tahunan",
    category: "tahunan",
    quotaCalendarDays: null,
    description: "Memotong saldo kuota cuti tahunan (maksimal 4 hari per pengajuan).",
  },
  {
    value: "Cuti Pernikahan",
    label: "Cuti Pernikahan (3 Hari)",
    shortLabel: "Cuti Pernikahan",
    category: "khusus",
    quotaCalendarDays: 3,
    description: "Cuti khusus pernikahan karyawan selama 3 hari efektif sesuai plotting shift (melewati hari Libur jadwal & tidak memotong cuti tahunan).",
  },
  {
    value: "Cuti Pernikahan Anak",
    label: "Cuti Pernikahan Anak (2 Hari)",
    shortLabel: "Cuti Pernikahan Anak",
    category: "khusus",
    quotaCalendarDays: 2,
    description: "Cuti khusus pernikahan anak karyawan selama 2 hari efektif sesuai plotting shift (melewati hari Libur jadwal & tidak memotong cuti tahunan).",
  },
  {
    value: "Cuti Meninggal Keluarga Inti",
    label: "Cuti Meninggal Dunia Keluarga Inti — Istri/Suami/Anak/Orang Tua/Mertua (2 Hari)",
    shortLabel: "Cuti Duka Keluarga Inti",
    category: "khusus",
    quotaCalendarDays: 2,
    description: "Cuti khusus kedukaan keluarga inti (istri, suami, anak, orang tua, atau mertua) selama 2 hari efektif sesuai plotting shift.",
  },
  {
    value: "Cuti Meninggal Saudara Kandung",
    label: "Cuti Meninggal Saudara Kandung Seibu/Seayah (1 Hari)",
    shortLabel: "Cuti Duka Saudara Kandung",
    category: "khusus",
    quotaCalendarDays: 1,
    description: "Cuti khusus kedukaan saudara kandung seibu/seayah selama 1 hari efektif sesuai plotting shift.",
  },
  {
    value: "Cuti Meninggal Orang Serumah",
    label: "Cuti Meninggal Dunia Orang Serumah (1 Hari)",
    shortLabel: "Cuti Duka Orang Serumah",
    category: "khusus",
    quotaCalendarDays: 1,
    description: "Cuti khusus kedukaan orang yang tinggal serumah dengan karyawan selama 1 hari efektif sesuai plotting shift.",
  },
  {
    value: "Cuti Musibah Kebakaran",
    label: "Cuti Musibah Kebakaran Tempat Tinggal (2 Hari)",
    shortLabel: "Cuti Musibah Kebakaran",
    category: "khusus",
    quotaCalendarDays: 2,
    description: "Cuti khusus musibah kebakaran tempat tinggal karyawan selama 2 hari efektif sesuai plotting shift.",
  },
  {
    value: "Cuti Istri Melahirkan",
    label: "Cuti Istri Melahirkan (2 Hari)",
    shortLabel: "Cuti Istri Melahirkan",
    category: "khusus",
    quotaCalendarDays: 2,
    description: "Cuti khusus mendampingi istri melahirkan selama 2 hari efektif sesuai plotting shift.",
  },
  {
    value: "Cuti Khitanan Anak",
    label: "Cuti Khitanan Anak (2 Hari)",
    shortLabel: "Cuti Khitanan Anak",
    category: "khusus",
    quotaCalendarDays: 2,
    description: "Cuti khusus khitanan anak karyawan selama 2 hari efektif sesuai plotting shift.",
  },
  {
    value: "Cuti Pembaptisan Anak",
    label: "Cuti Pembaptisan Anak (2 Hari)",
    shortLabel: "Cuti Pembaptisan Anak",
    category: "khusus",
    quotaCalendarDays: 2,
    description: "Cuti khusus pembaptisan anak karyawan selama 2 hari efektif sesuai plotting shift.",
  },
];

export function getCutiTypeConfig(jenisCuti?: string | null): CutiTypeConfig {
  const normalized = (jenisCuti || "Tahunan").trim().toLowerCase();
  const matched = CUTI_TYPE_CONFIGS.find((c) => c.value.toLowerCase() === normalized);
  if (matched) return matched;
  return CUTI_TYPE_CONFIGS[0];
}

export function isCutiKhususType(jenisCuti?: string | null): boolean {
  if (!jenisCuti) return false;
  const normalized = jenisCuti.trim().toLowerCase();
  if (normalized === "tahunan" || normalized === "cuti tahunan" || normalized === "sakit") {
    return false;
  }
  const matched = CUTI_TYPE_CONFIGS.find((c) => c.value.toLowerCase() === normalized);
  if (matched) {
    return matched.category === "khusus";
  }
  return (
    normalized.includes("khusus") ||
    normalized.includes("pernikahan") ||
    normalized.includes("meninggal") ||
    normalized.includes("melahirkan") ||
    normalized.includes("khitanan") ||
    normalized.includes("pembaptisan") ||
    normalized.includes("serumah") ||
    normalized.includes("kebakaran") ||
    normalized.includes("musibah")
  );
}
