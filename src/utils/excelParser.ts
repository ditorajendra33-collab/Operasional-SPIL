import * as XLSX from 'xlsx';
import { RawTripRecord } from '../types/logistics';

export interface ParseResult {
  records: RawTripRecord[];
  matchedColumns: Record<string, string>;
  missingRequired: string[];
  sheetName: string;
  totalRowsRead: number;
}

type FieldKey = keyof Omit<RawTripRecord, 'id'>;

const FIELD_ALIASES: Record<FieldKey, string[]> = {
  area: ['area', 'wilayah', 'region', 'cabang', 'site', 'pool'],
  bulan: ['bulan', 'month', 'periode'],
  tanggal: ['tanggal', 'tgl', 'date', 'hari'],
  namaDriver: ['nama driver', 'driver', 'nama supir', 'supir', 'pengemudi'],
  noPol: ['no pol', 'nopol', 'no. pol', 'plat nomor', 'no polisi', 'unit', 'kendaraan'],
  tujuanCustomer: ['customer', 'tujuan', 'tujuan customer', 'pelanggan', 'rute', 'destinasi'],
  totalWaktuTunggu: [
    'total waktu tunggu (sesuai trip plan)',
    'total waktu tunggu',
    'waktu tunggu',
    'waiting time',
    'tunggu',
  ],
  wh: ['wh', 'working hours', 'jam kerja', 'wh (working hours)'],
  totalWh: ['total wh', 'total working hours', 'total jam kerja'],
  aktualTotalDh: ['aktual total dh', 'actual total dh', 'total dh', 'dh', 'driving hours', 'aktual dh'],
  aktualKm: ['aktual km yang ditempuh', 'aktual km', 'actual km', 'jarak tempuh', 'km tempuh'],
  lamaIstirahatOff: [
    'lama waktu istirahat (off) sebelum bekerja',
    'lama waktu isitrahat (off) sebelum bekerja',
    'lama waktu istirahat',
    'waktu istirahat',
    'istirahat off',
    'lama off',
    'off',
    'rest hours',
  ],
  jamKembaliBekerja: [
    'jam dapat kembali bekerja selanjutnya',
    'jam kembali bekerja',
    'kembali bekerja',
    'next duty',
    'jam siap kerja',
  ],
  jamKeluarDepo: ['jam keluar dari depo', 'keluar depo', 'jam keluar depo', 'out depo'],
  jamTibaLobp: ['jamtiba di lobp', 'jam tiba di lobp', 'tiba di lobp', 'tiba lobp', 'jam tiba lobp'],
  jamBerangkatWhCustomer: [
    'jam berangkat dari wh / customer',
    'jam berangkat dari wh',
    'berangkat wh',
    'berangkat customer',
    'keluar wh',
  ],
  jamTibaPort: [
    'jam tiba di port (jika pengiriman ke port)',
    'jam tiba di port',
    'tiba di port',
    'tiba port',
    'jam tiba port',
  ],
  jamBerangkatPortGarasi: [
    'jam berangkat dari port menuju garasi',
    'jam berangkat dari port',
    'berangkat port',
    'keluar port',
  ],
  jamTibaGarasi: ['jam tiba di garasi', 'tiba di garasi', 'tiba garasi', 'masuk garasi'],
  jamPulangGarasi: [
    'jam pulang dari garasi (out)',
    'jam pulang dari garasi',
    'pulang dari garasi',
    'jam pulang',
    'pulang garasi',
  ],
  kmOut: [
    'km truk keluar dari garasi (out)',
    'km keluar garasi',
    'km out',
    'km (out)',
    'odo out',
    'odometer out',
  ],
  kmIn: [
    'km (in) truk masuk garasi setelah pengiriman',
    'km masuk garasi',
    'km in',
    'km (in)',
    'odo in',
    'odometer in',
  ],
  accidentCount: ['accident rate', 'accident', 'kecelakaan', 'jumlah kecelakaan'],
  fatalityCount: ['fatality', 'fatalitas', 'korban jiwa'],
  driverTrainingCompliant: ['driver training compliance', 'driver training', 'training driver', 'sertifikasi driver'],
  preTripInspectionCompliant: ['pre-trip inspection', 'pre trip inspection', 'p2h', 'inspeksi pra trip'],
  speedCompliancePct: ['speed compliance', 'kepatuhan kecepatan', 'speed'],
  journeyPlanCompliant: ['journey plan compliance', 'journey plan', 'kepatuhan trip plan'],
};

function normalizeHeader(h: string): string {
  return h
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseNumber(val: unknown): number {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : 0;
  }
  if (val === null || val === undefined) return 0;
  let str = String(val).trim();
  if (!str) return 0;
  // Remove units like "jam", "km", etc.
  str = str.replace(/[^\d.,-]/g, '');
  // Handle Indonesian decimal comma vs thousand dot
  if (str.includes(',') && str.includes('.')) {
    // e.g. 1.250,5 -> remove dots, replace comma with dot
    str = str.replace(/\./g, '').replace(',', '.');
  } else if (str.includes(',')) {
    str = str.replace(',', '.');
  }
  const n = parseFloat(str);
  return Number.isFinite(n) ? n : 0;
}

function parseBooleanCompliance(val: unknown, defaultVal = true): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val > 0;
  const str = String(val ?? '').trim().toLowerCase();
  if (!str) return defaultVal;
  if (['0', 'tidak', 'no', 'false', 'gagal', 'belum', 'non-compliant'].includes(str)) {
    return false;
  }
  if (str.endsWith('%')) {
    return parseNumber(str) >= 100;
  }
  return true;
}

function excelSerialToDateStr(serial: number): string {
  // Excel epoch starts 1899-12-30
  const utcDays = Math.floor(serial - 25569);
  const date = new Date(utcDays * 86400 * 1000);
  if (Number.isNaN(date.getTime())) return '';
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeDateStr(val: unknown): string {
  if (typeof val === 'number' && val > 20000 && val < 80000) {
    return excelSerialToDateStr(val);
  }
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const str = String(val ?? '').trim();
  if (!str) return '';
  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (dmy) {
    const day = dmy[1].padStart(2, '0');
    const mon = dmy[2].padStart(2, '0');
    const yr = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
    return `${yr}-${mon}-${day}`;
  }
  return str;
}

function deriveMonthFromDate(dateStr: string): string {
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const mIdx = parseInt(parts[1], 10) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      return `${months[mIdx]} ${parts[0]}`;
    }
  }
  return 'Tidak Diketahui';
}

function normalizeTimeStr(val: unknown): string {
  if (typeof val === 'number') {
    // Excel fractional day (0.0 to <1.0) or date+time serial
    const fraction = val % 1;
    const totalMinutes = Math.round(fraction * 24 * 60);
    const h = Math.floor(totalMinutes / 60) % 24;
    const m = totalMinutes % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return `${String(val.getHours()).padStart(2, '0')}:${String(val.getMinutes()).padStart(2, '0')}`;
  }
  const str = String(val ?? '').trim();
  if (!str) return '';
  const match = str.match(/(\d{1,2})[:.](\d{2})/);
  if (match) {
    return `${match[1].padStart(2, '0')}:${match[2]}`;
  }
  return str;
}

function normalizeNoPol(val: unknown): string {
  const raw = String(val ?? '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
  if (!raw) return '-';
  const compact = raw.replace(/\s+/g, '');
  const match = compact.match(/^([A-Z]{1,2})(\d{1,4})([A-Z]{1,3})$/);
  if (match) {
    return `${match[1]} ${match[2]} ${match[3]}`;
  }
  return raw;
}

const PLATE_TO_DEFAULT_DRIVER: Record<string, string> = {
  'B 9458 FEH': 'Ludi',
  'B 9595 FEH': 'Hendri',
  'B 9597 FEH': 'Masroni',
  'B 9459 FEH': 'Robi',
  'B 9596 FEH': 'M Anwar',
  'B 9135 UWY': 'Heri S',
  'L 8247 US': 'Rendra',
  'L 8195 US': 'Aripin',
  'L 8477 UUC': 'Agus',
  'L 8293 UQ': 'Asep',
};

function normalizeDriverName(val: unknown, normalizedPlate: string, rowIdx: number): string {
  const str = String(val ?? '').replace(/\s+/g, ' ').trim();
  if (!str) {
    return PLATE_TO_DEFAULT_DRIVER[normalizedPlate] ?? `Driver ${rowIdx + 1}`;
  }
  const lower = str.toLowerCase();
  if (lower === 'anwar') return 'M Anwar';
  if (lower === 'heri') return 'Heri S';
  return str;
}

function findBestColumn(headers: string[], field: FieldKey): string | null {
  const aliases = FIELD_ALIASES[field];
  const normalizedHeaders = headers.map((h) => ({ raw: h, norm: normalizeHeader(h) }));

  // 1. Exact alias match
  for (const alias of aliases) {
    const found = normalizedHeaders.find((h) => h.norm === alias);
    if (found) return found.raw;
  }

  // 2. Partial contains match
  for (const alias of aliases) {
    const found = normalizedHeaders.find((h) => h.norm.includes(alias) || alias.includes(h.norm));
    if (found && found.norm.length >= 2) return found.raw;
  }

  return null;
}

export async function parseSpreadsheetFile(file: File): Promise<ParseResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('File tidak memiliki sheet data yang dapat dibaca.');
  }

  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  if (!rows.length) {
    throw new Error('Sheet pertama kosong atau tidak memiliki baris data.');
  }

  const headers = Object.keys(rows[0]);
  const matchedColumns: Record<string, string> = {};

  (Object.keys(FIELD_ALIASES) as FieldKey[]).forEach((field) => {
    const matched = findBestColumn(headers, field);
    if (matched) {
      matchedColumns[field] = matched;
    }
  });

  const requiredFields: FieldKey[] = ['namaDriver', 'noPol'];
  const missingRequired = requiredFields.filter((f) => !matchedColumns[f]);

  const records: RawTripRecord[] = rows
    .filter((row) => Object.values(row).some((v) => String(v ?? '').trim() !== ''))
    .map((row, idx) => {
      const getVal = (field: FieldKey) => {
        const col = matchedColumns[field];
        return col ? row[col] : '';
      };

      const tanggal = normalizeDateStr(getVal('tanggal')) || new Date().toISOString().slice(0, 10);
      const rawBulan = String(getVal('bulan') ?? '').trim();
      const bulan = rawBulan || deriveMonthFromDate(tanggal);
      const noPol = normalizeNoPol(getVal('noPol'));
      const namaDriver = normalizeDriverName(getVal('namaDriver'), noPol, idx);

      return {
        id: `UP-${String(idx + 1).padStart(3, '0')}`,
        area: String(getVal('area') ?? '').trim() || 'Umum',
        bulan,
        tanggal,
        namaDriver,
        noPol,
        tujuanCustomer: String(getVal('tujuanCustomer') ?? '').trim() || undefined,
        totalWaktuTunggu: parseNumber(getVal('totalWaktuTunggu')),
        wh: parseNumber(getVal('wh')),
        totalWh: parseNumber(getVal('totalWh')) || parseNumber(getVal('wh')),
        aktualTotalDh: parseNumber(getVal('aktualTotalDh')),
        aktualKm: parseNumber(getVal('aktualKm')),
        lamaIstirahatOff: parseNumber(getVal('lamaIstirahatOff')),
        jamKembaliBekerja: String(getVal('jamKembaliBekerja') ?? '').trim() || '-',
        jamKeluarDepo: normalizeTimeStr(getVal('jamKeluarDepo')),
        jamTibaLobp: normalizeTimeStr(getVal('jamTibaLobp')),
        jamBerangkatWhCustomer: normalizeTimeStr(getVal('jamBerangkatWhCustomer')),
        jamTibaPort: normalizeTimeStr(getVal('jamTibaPort')),
        jamBerangkatPortGarasi: normalizeTimeStr(getVal('jamBerangkatPortGarasi')),
        jamTibaGarasi: normalizeTimeStr(getVal('jamTibaGarasi')),
        jamPulangGarasi: normalizeTimeStr(getVal('jamPulangGarasi')),
        kmOut: parseNumber(getVal('kmOut')),
        kmIn: parseNumber(getVal('kmIn')),
        accidentCount: matchedColumns.accidentCount ? parseNumber(getVal('accidentCount')) : 0,
        fatalityCount: matchedColumns.fatalityCount ? parseNumber(getVal('fatalityCount')) : 0,
        driverTrainingCompliant: matchedColumns.driverTrainingCompliant
          ? parseBooleanCompliance(getVal('driverTrainingCompliant'), true)
          : true,
        preTripInspectionCompliant: matchedColumns.preTripInspectionCompliant
          ? parseBooleanCompliance(getVal('preTripInspectionCompliant'), true)
          : true,
        speedCompliancePct: matchedColumns.speedCompliancePct
          ? parseNumber(getVal('speedCompliancePct'))
          : undefined,
        journeyPlanCompliant: matchedColumns.journeyPlanCompliant
          ? parseBooleanCompliance(getVal('journeyPlanCompliant'), true)
          : undefined,
      };
    });

  return {
    records,
    matchedColumns,
    missingRequired,
    sheetName,
    totalRowsRead: records.length,
  };
}

export function downloadExcelTemplate() {
  const sampleRows = [
    {
      Area: 'Cikarang',
      Bulan: 'November 2026',
      Tanggal: '2026-11-24',
      'Nama Driver': 'Ahmad Fauzi',
      'No Pol': 'B 9241 UEX',
      Customer: 'PT Astra Otoparts',
      'Total Waktu Tunggu (Sesuai Trip Plan)': 2.5,
      WH: 8.5,
      'Total WH': 11.0,
      'Aktual Total DH': 5.2,
      'Aktual KM yang ditempuh': 142,
      'Lama waktu istirahat (off) sebelum bekerja': 9.5,
      'Jam dapat kembali bekerja Selanjutnya': '25 Nov 06:30',
      'Jam Keluar dari Depo': '06:00',
      'Jam Tiba di LOBP': '07:15',
      'Jam Berangkat dari WH / Customer': '09:30',
      'Jam Tiba di Port': '11:45',
      'Jam berangkat dari Port menuju Garasi': '14:15',
      'Jam tiba di garasi': '16:10',
      'Jam Pulang dari Garasi': '17:00',
      'KM Truk keluar dari Garasi (Out)': 145210,
      'KM (In) Truk masuk Garasi setelah pengiriman': 145354,
      'Accident Rate': 0,
      Fatality: 0,
      'Driver Training Compliance': '100%',
      'Pre-Trip Inspection': '100%',
      'Speed Compliance': 97.5,
      'Journey Plan Compliance': '100%',
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data Pengiriman');
  XLSX.writeFile(wb, 'Template_Operasional_Logistik_DH_WH.xlsx');
}
