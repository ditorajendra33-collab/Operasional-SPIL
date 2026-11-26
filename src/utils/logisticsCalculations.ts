import {
  FatigueStatus,
  KmValidationStatus,
  ProcessedTrip,
  RawTripRecord,
  RouteSegmentDuration,
  SegmentSummary,
} from '../types/logistics';

export const HIGH_WAIT_THRESHOLD_HOURS = 4.0;
export const KM_TOLERANCE_OK = 5;
export const KM_TOLERANCE_WARNING = 20;

/**
 * Parse time string like "08:30", "08.30", "8:30", or "25 Nov 06:30" into minutes from 00:00.
 * Returns null if invalid or empty.
 */
export function parseTimeToMinutes(timeStr: string | undefined | null): number | null {
  if (!timeStr) return null;
  const cleaned = String(timeStr).trim();
  const match = cleaned.match(/(\d{1,2})[:.](\d{2})/);
  if (!match) return null;
  const hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  if (Number.isNaN(hours) || Number.isNaN(minutes) || hours > 23 || minutes > 59) {
    return null;
  }
  return hours * 60 + minutes;
}

/**
 * Calculate duration in hours between two HH:mm strings, handling overnight rollover (+24h).
 */
export function calcDurationHours(startStr: string, endStr: string): number | null {
  const start = parseTimeToMinutes(startStr);
  const end = parseTimeToMinutes(endStr);
  if (start === null || end === null) return null;
  let diff = end - start;
  if (diff < 0) {
    diff += 24 * 60;
  }
  return Math.round((diff / 60) * 100) / 100;
}

export function classifyFatigue(restHours: number): {
  status: FatigueStatus;
  label: string;
} {
  if (restHours >= 8) {
    return { status: 'aman', label: 'Aman' };
  }
  if (restHours >= 6) {
    return { status: 'waspada', label: 'Waspada' };
  }
  return { status: 'risiko', label: 'Risiko Fatigue' };
}

export function classifyKmValidation(
  odometerKm: number,
  aktualKm: number,
  kmOut = 0,
  kmIn = 0
): {
  status: KmValidationStatus;
  label: string;
  diff: number;
  absDiff: number;
} {
  if (kmOut === 0 && kmIn === 0 && aktualKm === 0) {
    return { status: 'sesuai', label: 'Belum Diisi', diff: 0, absDiff: 0 };
  }

  const diff = Math.round((odometerKm - aktualKm) * 10) / 10;
  const absDiff = Math.abs(diff);

  if (odometerKm <= 0 || absDiff > KM_TOLERANCE_WARNING) {
    return { status: 'anomali', label: 'Anomali KM', diff, absDiff };
  }
  if (absDiff > KM_TOLERANCE_OK) {
    return { status: 'deviasi', label: 'Deviasi Ringan', diff, absDiff };
  }
  return { status: 'sesuai', label: 'Sesuai', diff, absDiff };
}

export function processTripRecord(raw: RawTripRecord): ProcessedTrip {
  const fatigue = classifyFatigue(raw.lamaIstirahatOff);
  const odometerKm = Math.round((raw.kmIn - raw.kmOut) * 10) / 10;
  const kmVal = classifyKmValidation(odometerKm, raw.aktualKm, raw.kmOut, raw.kmIn);

  const segments: RouteSegmentDuration[] = [
    {
      key: 'depo_lobp',
      label: 'Depo → Tiba di LOBP',
      shortLabel: 'Depo → LOBP',
      fromLabel: 'Jam Keluar dari Depo',
      toLabel: 'Jam Tiba di LOBP',
      hours: calcDurationHours(raw.jamKeluarDepo, raw.jamTibaLobp),
      type: 'transit',
    },
    {
      key: 'lobp_wh',
      label: 'Proses LOBP / WH → Berangkat Customer',
      shortLabel: 'Muat LOBP/WH',
      fromLabel: 'Jam Tiba di LOBP',
      toLabel: 'Jam Berangkat dari WH / Customer',
      hours: calcDurationHours(raw.jamTibaLobp, raw.jamBerangkatWhCustomer),
      type: 'dwell',
    },
    {
      key: 'wh_port',
      label: 'WH / Customer → Tiba di Port',
      shortLabel: 'WH → Port',
      fromLabel: 'Jam Berangkat dari WH / Customer',
      toLabel: 'Jam Tiba di Port (Jika pengiriman ke Port)',
      hours: calcDurationHours(raw.jamBerangkatWhCustomer, raw.jamTibaPort),
      type: 'transit',
    },
    {
      key: 'port_dwell',
      label: 'Antrean / Bongkar di Port',
      shortLabel: 'Dwell Port',
      fromLabel: 'Jam Tiba di Port (Jika pengiriman ke Port)',
      toLabel: 'Jam berangkat dari Port menuju Garasi',
      hours: calcDurationHours(raw.jamTibaPort, raw.jamBerangkatPortGarasi),
      type: 'dwell',
    },
    {
      key: 'port_garasi',
      label: 'Port → Tiba di Garasi',
      shortLabel: 'Port → Garasi',
      fromLabel: 'Jam berangkat dari Port menuju Garasi',
      toLabel: 'Jam tiba di garasi',
      hours: calcDurationHours(raw.jamBerangkatPortGarasi, raw.jamTibaGarasi),
      type: 'transit',
    },
    {
      key: 'garasi_pulang',
      label: 'Proses Garasi → Jam Pulang',
      shortLabel: 'Proses Garasi',
      fromLabel: 'Jam tiba di garasi',
      toLabel: 'Jam Pulang dari Garasi (Out)',
      hours: calcDurationHours(raw.jamTibaGarasi, raw.jamPulangGarasi),
      type: 'dwell',
    },
  ];

  let bottleneckSegment: RouteSegmentDuration | null = null;
  let totalTrackedHours = 0;

  for (const seg of segments) {
    if (seg.hours !== null) {
      totalTrackedHours += seg.hours;
      if (!bottleneckSegment || seg.hours > (bottleneckSegment.hours ?? -1)) {
        bottleneckSegment = seg;
      }
    }
  }

  const highWaitAnomaly = raw.totalWaktuTunggu >= HIGH_WAIT_THRESHOLD_HOURS;
  const fatigueAnomaly = fatigue.status === 'risiko' || fatigue.status === 'waspada';
  const kmAnomaly = kmVal.status === 'anomali';

  return {
    ...raw,
    fatigueStatus: fatigue.status,
    fatigueLabel: fatigue.label,
    odometerKm,
    kmDifference: kmVal.diff,
    absKmDifference: kmVal.absDiff,
    kmStatus: kmVal.status,
    kmStatusLabel: kmVal.label,
    segments,
    bottleneckSegment,
    totalTrackedHours: Math.round(totalTrackedHours * 100) / 100,
    highWaitAnomaly,
    fatigueAnomaly,
    kmAnomaly,
    hasAnyAnomaly: highWaitAnomaly || fatigue.status === 'risiko' || kmAnomaly,
  };
}

export function summarizeSegments(trips: ProcessedTrip[]): SegmentSummary[] {
  const templates = [
    { key: 'depo_lobp', label: 'Depo → Tiba di LOBP', shortLabel: 'Depo → LOBP', type: 'transit' as const },
    { key: 'lobp_wh', label: 'Antrean & Muat LOBP / WH', shortLabel: 'Muat LOBP/WH', type: 'dwell' as const },
    { key: 'wh_port', label: 'WH / Customer → Tiba di Port', shortLabel: 'WH → Port', type: 'transit' as const },
    { key: 'port_dwell', label: 'Antrean & Bongkar di Port', shortLabel: 'Dwell Port', type: 'dwell' as const },
    { key: 'port_garasi', label: 'Port → Tiba di Garasi', shortLabel: 'Port → Garasi', type: 'transit' as const },
    { key: 'garasi_pulang', label: 'Serah Terima di Garasi → Pulang', shortLabel: 'Proses Garasi', type: 'dwell' as const },
  ];

  const rawStats = templates.map((tpl) => {
    let total = 0;
    let max = 0;
    let count = 0;
    for (const trip of trips) {
      const seg = trip.segments.find((s) => s.key === tpl.key);
      if (seg && seg.hours !== null) {
        total += seg.hours;
        if (seg.hours > max) max = seg.hours;
        count += 1;
      }
    }
    const avg = count > 0 ? total / count : 0;
    return {
      ...tpl,
      avgHours: Math.round(avg * 100) / 100,
      maxHours: Math.round(max * 100) / 100,
      totalHours: Math.round(total * 100) / 100,
      sampleCount: count,
    };
  });

  const sumAvg = rawStats.reduce((acc, s) => acc + s.avgHours, 0);
  let maxAvg = -1;
  let bottleneckKey = '';
  for (const s of rawStats) {
    if (s.avgHours > maxAvg && s.sampleCount > 0) {
      maxAvg = s.avgHours;
      bottleneckKey = s.key;
    }
  }

  return rawStats.map((s) => ({
    ...s,
    sharePercent: sumAvg > 0 ? Math.round((s.avgHours / sumAvg) * 1000) / 10 : 0,
    isBottleneck: s.key === bottleneckKey && s.avgHours > 0,
  }));
}

export function formatNum(val: number, decimals = 1): string {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
}

export function formatInt(val: number): string {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(Math.round(val));
}

export function formatDurationText(hours: number | null): string {
  if (hours === null || Number.isNaN(hours)) return '—';
  const totalMins = Math.round(hours * 60);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h === 0) return `${m} mnt`;
  if (m === 0) return `${h} jam`;
  return `${h}j ${m}m`;
}

export function formatDateId(dateStr: string): string {
  if (!dateStr) return '—';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const mIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (Number.isNaN(mIdx) || mIdx < 0 || mIdx > 11 || Number.isNaN(day)) return dateStr;
  return `${day} ${months[mIdx]} ${parts[0]}`;
}

export function exportTripsToCsv(trips: ProcessedTrip[], filename = 'laporan-operasional-armada.csv') {
  const headers = [
    'ID Trip',
    'Area',
    'Bulan',
    'Tanggal',
    'Nama Driver',
    'No Pol',
    'Customer / Tujuan',
    'Total Waktu Tunggu (Sesuai Trip Plan)',
    'WH',
    'Total WH',
    'Aktual Total DH',
    'Aktual KM yang ditempuh',
    'Lama waktu istirahat (off) sebelum bekerja',
    'Status Fatigue',
    'Jam dapat kembali bekerja Selanjutnya',
    'Jam Keluar dari Depo',
    'Jam Tiba di LOBP',
    'Jam Berangkat dari WH / Customer',
    'Jam Tiba di Port (Jika pengiriman ke Port)',
    'Jam berangkat dari Port menuju Garasi',
    'Jam tiba di garasi',
    'Jam Pulang dari Garasi (Out)',
    'Segmen Terlama (Bottleneck)',
    'KM Truk keluar dari Garasi (Out)',
    'KM (In) Truk masuk Garasi setelah pengiriman',
    'Selisih Odometer (KM)',
    'Selisih Validasi KM',
    'Status Validasi KM',
  ];

  const escapeCell = (v: string | number | undefined) => {
    const str = v === undefined || v === null ? '' : String(v);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = trips.map((t) => [
    t.id,
    t.area,
    t.bulan,
    t.tanggal,
    t.namaDriver,
    t.noPol,
    t.tujuanCustomer ?? '',
    t.totalWaktuTunggu,
    t.wh,
    t.totalWh,
    t.aktualTotalDh,
    t.aktualKm,
    t.lamaIstirahatOff,
    t.fatigueLabel,
    t.jamKembaliBekerja,
    t.jamKeluarDepo,
    t.jamTibaLobp,
    t.jamBerangkatWhCustomer,
    t.jamTibaPort,
    t.jamBerangkatPortGarasi,
    t.jamTibaGarasi,
    t.jamPulangGarasi,
    t.bottleneckSegment ? `${t.bottleneckSegment.shortLabel} (${t.bottleneckSegment.hours} jam)` : '',
    t.kmOut,
    t.kmIn,
    t.odometerKm,
    t.kmDifference,
    t.kmStatusLabel,
  ]);

  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
