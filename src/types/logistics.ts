export type FatigueStatus = 'aman' | 'waspada' | 'risiko';

export type KmValidationStatus = 'sesuai' | 'deviasi' | 'anomali';

export interface RawTripRecord {
  id: string;
  area: string;
  bulan: string;
  tanggal: string; // YYYY-MM-DD
  namaDriver: string;
  noPol: string;
  tujuanCustomer?: string;

  // 5 Metrik Utama
  totalWaktuTunggu: number; // jam (Sesuai Trip Plan)
  wh: number; // Working Hours (jam)
  totalWh: number; // Total WH (jam)
  aktualTotalDh: number; // Aktual Total DH (jam)
  aktualKm: number; // Aktual KM yang ditempuh

  // Keselamatan / Fatigue
  lamaIstirahatOff: number; // jam sebelum bekerja
  jamKembaliBekerja: string; // e.g., "06:30" or "25 Nov 06:30"

  // 7 Titik Kritis Rute (HH:mm)
  jamKeluarDepo: string;
  jamTibaLobp: string;
  jamBerangkatWhCustomer: string;
  jamTibaPort: string;
  jamBerangkatPortGarasi: string;
  jamTibaGarasi: string;
  jamPulangGarasi: string;

  // Validasi KM Garasi
  kmOut: number; // KM Truk keluar dari Garasi (Out)
  kmIn: number; // KM (In) Truk masuk Garasi setelah pengiriman

  // Safety & Compliance KPI (opsional pada upload Excel, otomatis dihitung/default)
  accidentCount?: number;
  fatalityCount?: number;
  driverTrainingCompliant?: boolean;
  preTripInspectionCompliant?: boolean;
  speedCompliancePct?: number;
  journeyPlanCompliant?: boolean;
}

export interface RouteSegmentDuration {
  key: string;
  label: string;
  shortLabel: string;
  fromLabel: string;
  toLabel: string;
  hours: number | null; // null if timestamp missing
  type: 'transit' | 'dwell';
}

export interface ProcessedTrip extends RawTripRecord {
  fatigueStatus: FatigueStatus;
  fatigueLabel: string;
  odometerKm: number; // kmIn - kmOut
  kmDifference: number; // odometerKm - aktualKm
  absKmDifference: number;
  kmStatus: KmValidationStatus;
  kmStatusLabel: string;
  segments: RouteSegmentDuration[];
  bottleneckSegment: RouteSegmentDuration | null;
  totalTrackedHours: number;
  highWaitAnomaly: boolean; // >= 4 jam
  fatigueAnomaly: boolean; // < 8 jam (waspada/risiko)
  kmAnomaly: boolean; // |diff| > 15 km or negative odometer
  hasAnyAnomaly: boolean;
}

export interface FilterState {
  area: string;
  bulan: string;
  tanggal: string;
  namaDriver: string;
  noPol: string;
  search: string;
}

export interface SegmentSummary {
  key: string;
  label: string;
  shortLabel: string;
  type: 'transit' | 'dwell';
  avgHours: number;
  maxHours: number;
  totalHours: number;
  sampleCount: number;
  sharePercent: number;
  isBottleneck: boolean;
}

export type ActiveSection = 'semua' | 'ringkasan' | 'fatigue' | 'rute' | 'riwayat';
