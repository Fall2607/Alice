export interface EmployeePeriodMeta {
  readonly tanggal_masuk?: string | null;
  readonly tanggal_habis_kontrak?: string | null;
}

export interface CutiPeriodBucket<TLeave, TLog = never> {
  readonly key: string;
  readonly title: string;
  readonly dateRangeLabel: string;
  readonly sortYear: number;
  readonly isContractPeriod: boolean;
  readonly leaves: TLeave[];
  readonly logs: TLog[];
}

function parseDateSafe(raw?: string | null): Date | null {
  if (!raw) return null;
  const isoDateMatch = String(raw).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoDateMatch) {
    const y = Number(isoDateMatch[1]);
    const m = Number(isoDateMatch[2]) - 1;
    const d = Number(isoDateMatch[3]);
    return new Date(y, m, d);
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

function formatShortDateId(date: Date): string {
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function resolvePeriodForDate(
  targetDate: Date,
  contractEndAnchor: Date | null
): {
  key: string;
  title: string;
  dateRangeLabel: string;
  sortYear: number;
  isContractPeriod: boolean;
} {
  if (!contractEndAnchor) {
    const year = targetDate.getFullYear();
    return {
      key: `year-${year}`,
      title: `Periode Tahun ${year}`,
      dateRangeLabel: `1 Jan ${year} – 31 Des ${year}`,
      sortYear: year,
      isContractPeriod: false,
    };
  }

  const anchorMonth = contractEndAnchor.getMonth();
  const anchorDay = contractEndAnchor.getDate();

  const endInSameYear = new Date(targetDate.getFullYear(), anchorMonth, anchorDay);
  const endYear =
    targetDate.getTime() <= endInSameYear.getTime()
      ? targetDate.getFullYear()
      : targetDate.getFullYear() + 1;
  const startYear = endYear - 1;

  const periodStart = new Date(startYear, anchorMonth, anchorDay + 1);
  const periodEnd = new Date(endYear, anchorMonth, anchorDay);

  return {
    key: `contract-${startYear}-${endYear}`,
    title: `Periode Kontrak ${startYear} - ${endYear}`,
    dateRangeLabel: `${formatShortDateId(periodStart)} – ${formatShortDateId(periodEnd)}`,
    sortYear: endYear,
    isContractPeriod: true,
  };
}

/**
 * Mengelompokkan data cuti (dan opsional log penyesuaian HC) berdasarkan:
 * - Periode Kontrak (misal 2025 - 2026, 2026 - 2027) jika pegawai memiliki `tanggal_habis_kontrak`
 * - Periode Tahunan (misal Tahun 2026, Tahun 2025) jika pegawai tetap (tanpa informasi habis kontrak)
 */
export function groupByCutiPeriod<TLeave, TLog = never>(options: {
  employee: EmployeePeriodMeta | null | undefined;
  leaves: readonly TLeave[];
  getLeaveDate: (item: TLeave) => string | null | undefined;
  logs?: readonly TLog[];
  getLogDate?: (item: TLog) => string | null | undefined;
}): CutiPeriodBucket<TLeave, TLog>[] {
  const { employee, leaves, getLeaveDate, logs = [], getLogDate } = options;
  const contractEndAnchor = parseDateSafe(employee?.tanggal_habis_kontrak);

  const buckets = new Map<string, CutiPeriodBucket<TLeave, TLog>>();

  const ensureBucket = (rawDate?: string | null) => {
    const parsed = parseDateSafe(rawDate) ?? new Date();
    const meta = resolvePeriodForDate(parsed, contractEndAnchor);
    let existing = buckets.get(meta.key);
    if (!existing) {
      existing = {
        ...meta,
        leaves: [],
        logs: [],
      };
      buckets.set(meta.key, existing);
    }
    return existing;
  };

  for (const leave of leaves) {
    const bucket = ensureBucket(getLeaveDate(leave));
    bucket.leaves.push(leave);
  }

  if (getLogDate) {
    for (const log of logs) {
      const bucket = ensureBucket(getLogDate(log));
      bucket.logs.push(log);
    }
  }

  return Array.from(buckets.values()).sort((a, b) => b.sortYear - a.sortYear);
}
