/**
 * Eligibility calculator and formatting helpers for Satyalancana Karya Satya
 * (mirrors SKY-(v0) evaluation logic against the 17 August 2026 award period).
 */

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(value) {
  if (!value || !ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function formatIndonesianDate(isoDate) {
  if (!isoDate || !isValidIsoDate(isoDate)) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function tierToRoman(tier) {
  if (tier === '30') return 'XXX';
  if (tier === '20') return 'XX';
  return 'X';
}

export function evaluateEligibility(input) {
  const reasons = [];

  if (!input?.cpnsTmt || !isValidIsoDate(input.cpnsTmt)) {
    return {
      eligible: false,
      recommendedTier: null,
      romanTier: null,
      effectiveYears: 0,
      effectiveMonths: 0,
      summary: 'Masukkan tanggal TMT SK CPNS yang valid untuk memeriksa kelayakan jenjang.',
      reasons: ['TMT SK CPNS belum diisi dengan format tanggal yang benar.'],
    };
  }

  const refStr = input.referenceDate && isValidIsoDate(input.referenceDate)
    ? input.referenceDate
    : '2026-08-17';

  const start = new Date(`${input.cpnsTmt}T00:00:00Z`);
  const ref = new Date(`${refStr}T00:00:00Z`);

  let totalMonths =
    (ref.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    (ref.getUTCMonth() - start.getUTCMonth());
  if (ref.getUTCDate() < start.getUTCDate()) {
    totalMonths -= 1;
  }

  const cltnMonths = input.hasCltn ? Math.max(0, Math.round((input.cltnYears || 0) * 12)) : 0;
  const effectiveTotalMonths = Math.max(0, totalMonths - cltnMonths);
  const effectiveYears = Math.floor(effectiveTotalMonths / 12);
  const effectiveMonths = effectiveTotalMonths % 12;

  if (input.hasDisciplinaryPenalty) {
    reasons.push('Memiliki catatan hukuman disiplin tingkat sedang atau berat yang memutus masa kerja.');
  }
  if (!input.performanceGood) {
    reasons.push('Penilaian prestasi kerja (SKP) dan presensi dalam 2 tahun terakhir harus minimal bernilai Baik.');
  }
  if (input.hasCltn && cltnMonths > 0) {
    reasons.push(`Masa Cuti di Luar Tanggungan Negara (${input.cltnYears} tahun) tidak dihitung dalam masa kerja efektif.`);
  }

  if (effectiveYears < 10) {
    reasons.push(`Masa kerja efektif tercatat ${effectiveYears} tahun ${effectiveMonths} bulan (minimal 10 tahun penuh).`);
  }

  if (input.hasDisciplinaryPenalty || !input.performanceGood || effectiveYears < 10) {
    return {
      eligible: false,
      recommendedTier: null,
      romanTier: null,
      effectiveYears,
      effectiveMonths,
      summary: 'Belum memenuhi seluruh persyaratan pengusulan Satyalancana Karya Satya periode 2026.',
      reasons,
    };
  }

  let recommendedTier = '10';
  if (effectiveYears >= 30) {
    recommendedTier = '30';
  } else if (effectiveYears >= 20) {
    recommendedTier = '20';
  }

  const romanTier = tierToRoman(recommendedTier);
  return {
    eligible: true,
    recommendedTier,
    romanTier,
    effectiveYears,
    effectiveMonths,
    summary: `Memenuhi syarat untuk diusulkan pada jenjang Satyalancana Karya Satya ${romanTier} (${recommendedTier} Tahun).`,
    reasons: [
      `Masa kerja efektif terhitung ${effectiveYears} tahun ${effectiveMonths} bulan per ${formatIndonesianDate(refStr)}.`,
      'Tidak memiliki hukuman disiplin sedang/berat dan penilaian kinerja minimal Baik.',
      ...reasons,
    ],
  };
}
