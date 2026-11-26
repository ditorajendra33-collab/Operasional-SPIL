import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  ShieldAlert,
} from 'lucide-react';
import { ProcessedTrip } from '../types/logistics';
import {
  exportTripsToCsv,
  formatDateId,
  formatInt,
  formatNum,
} from '../utils/logisticsCalculations';

interface HistoryTableSectionProps {
  trips: ProcessedTrip[];
  onSelectTrip: (trip: ProcessedTrip) => void;
}

type SortField =
  | 'tanggal'
  | 'namaDriver'
  | 'totalWaktuTunggu'
  | 'wh'
  | 'totalWh'
  | 'aktualTotalDh'
  | 'aktualKm'
  | 'lamaIstirahatOff'
  | 'absKmDifference';

export const HistoryTableSection: React.FC<HistoryTableSectionProps> = ({
  trips,
  onSelectTrip,
}) => {
  const [onlyAnomalies, setOnlyAnomalies] = useState(false);
  const [sortField, setSortField] = useState<SortField>('tanggal');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filteredAndSorted = useMemo(() => {
    const base = onlyAnomalies ? trips.filter((t) => t.hasAnyAnomaly || t.fatigueAnomaly) : trips;
    return [...base].sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortDir === 'asc' ? valA - valB : valB - valA;
      }
      return sortDir === 'asc'
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [trips, onlyAnomalies, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filteredAndSorted.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const anomalyCount = useMemo(
    () => trips.filter((t) => t.hasAnyAnomaly || t.fatigueAnomaly).length,
    [trips]
  );

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
    setPage(1);
  };

  const handleExport = () => {
    const today = new Date().toISOString().slice(0, 10);
    exportTripsToCsv(filteredAndSorted, `operasional-armada-${today}.csv`);
  };

  return (
    <section
      aria-label="Tabel Riwayat Lengkap dan Export CSV"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Header Toolbar */}
      <div className="p-4 sm:p-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
            Riwayat Operasional Lengkap
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Highlight otomatis untuk waktu tunggu tinggi (≥4 jam), istirahat kurang (&lt;8 jam), dan selisih KM (&gt;20 km).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setOnlyAnomalies((v) => !v);
              setPage(1);
            }}
            className={`min-h-[42px] px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 ${
              onlyAnomalies
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>Hanya Anomali ({anomalyCount})</span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={filteredAndSorted.length === 0}
            className="min-h-[42px] px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV ({filteredAndSorted.length})</span>
          </button>
        </div>
      </div>

      {/* Mobile Compact Card List (< md) */}
      <div className="md:hidden divide-y divide-slate-100">
        {pageItems.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Tidak ada baris data yang cocok dengan kriteria filter.
          </div>
        ) : (
          pageItems.map((trip) => (
            <button
              key={trip.id}
              type="button"
              onClick={() => onSelectTrip(trip)}
              className={`w-full text-left p-4 transition-colors ${
                trip.hasAnyAnomaly ? 'bg-red-50/40 hover:bg-red-50/70' : 'hover:bg-slate-50'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-sm text-slate-900">{trip.namaDriver}</div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    <span className="font-mono">{trip.noPol}</span> · {trip.area} ·{' '}
                    <span className="tabular-nums">{formatDateId(trip.tanggal)}</span>
                  </div>
                </div>
                <span className="text-xs font-medium text-emerald-700 shrink-0 inline-flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" />
                  Detail
                </span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-xs font-mono tabular-nums bg-slate-50 border border-slate-100 rounded-lg p-2.5">
                <div>
                  <div className="text-[11px] font-sans text-slate-500">WH / DH</div>
                  <div className="font-semibold text-slate-900">
                    {formatNum(trip.wh, 1)} / {formatNum(trip.aktualTotalDh, 1)}j
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-sans text-slate-500">Tunggu</div>
                  <div className={`font-semibold ${trip.highWaitAnomaly ? 'text-amber-700' : 'text-slate-900'}`}>
                    {formatNum(trip.totalWaktuTunggu, 1)} jam
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-sans text-slate-500">Off / KM</div>
                  <div className={`font-semibold ${trip.fatigueStatus === 'risiko' ? 'text-red-700' : 'text-slate-900'}`}>
                    {formatNum(trip.lamaIstirahatOff, 1)}j · {formatInt(trip.aktualKm)}
                  </div>
                </div>
              </div>

              {(trip.highWaitAnomaly || trip.fatigueAnomaly || trip.kmAnomaly) && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-medium">
                  {trip.fatigueStatus === 'risiko' && (
                    <span className="text-red-700">Risiko Fatigue (&lt;6j)</span>
                  )}
                  {trip.fatigueStatus === 'waspada' && (
                    <span className="text-amber-700">Istirahat Waspada (6–8j)</span>
                  )}
                  {trip.highWaitAnomaly && (
                    <span className="text-amber-800">Waktu Tunggu Tinggi</span>
                  )}
                  {trip.kmAnomaly && (
                    <span className="text-red-700">
                      Selisih KM ({trip.kmDifference > 0 ? '+' : ''}
                      {formatNum(trip.kmDifference, 1)} km)
                    </span>
                  )}
                </div>
              )}
            </button>
          ))
        )}
      </div>

      {/* Desktop Data Table (>= md) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-emerald-50/50 border-b border-slate-200 text-xs font-semibold text-slate-700">
              <th className="py-3 px-4 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort('tanggal')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  Tanggal & Area
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-3 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort('namaDriver')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  Nama Driver & No Pol
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort('totalWaktuTunggu')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  Total Waktu Tunggu
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort('wh')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  WH / Total WH
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort('aktualTotalDh')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  Aktual Total DH
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort('aktualKm')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  Aktual KM
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort('absKmDifference')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  Validasi KM
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-3 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort('lamaIstirahatOff')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  Istirahat (off) & Kembali
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-3 whitespace-nowrap">Bottleneck Rute</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {pageItems.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-12 text-center text-slate-500">
                  Tidak ada data pengiriman yang sesuai dengan filter.
                </td>
              </tr>
            ) : (
              pageItems.map((trip) => {
                const rowBg =
                  trip.fatigueStatus === 'risiko' || trip.kmAnomaly
                    ? 'bg-red-50/45 hover:bg-red-50/80'
                    : trip.highWaitAnomaly || trip.fatigueStatus === 'waspada'
                    ? 'bg-amber-50/35 hover:bg-amber-50/70'
                    : 'hover:bg-slate-50';

                return (
                  <tr
                    key={trip.id}
                    onClick={() => onSelectTrip(trip)}
                    className={`${rowBg} transition-colors cursor-pointer`}
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-medium text-slate-900 tabular-nums">
                        {formatDateId(trip.tanggal)}
                      </div>
                      <div className="text-xs text-slate-500">
                        {trip.area} · <span className="font-mono">{trip.id}</span>
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-medium text-slate-900">{trip.namaDriver}</div>
                      <div className="text-xs font-mono text-slate-600">{trip.noPol}</div>
                    </td>

                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <span
                        className={
                          trip.highWaitAnomaly
                            ? 'font-semibold text-amber-800 bg-amber-100/80 px-1.5 py-0.5 rounded'
                            : 'text-slate-900'
                        }
                      >
                        {formatNum(trip.totalWaktuTunggu, 1)} j
                      </span>
                    </td>

                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <span className="text-slate-900 font-medium">{formatNum(trip.wh, 1)}</span>
                      <span className="text-slate-400"> / {formatNum(trip.totalWh, 1)} j</span>
                    </td>

                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap text-slate-900">
                      {formatNum(trip.aktualTotalDh, 1)} j
                    </td>

                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap text-slate-900">
                      {formatInt(trip.aktualKm)} km
                    </td>

                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <div
                        className={`text-xs font-semibold ${
                          trip.kmStatus === 'anomali'
                            ? 'text-red-700'
                            : trip.kmStatus === 'deviasi'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {trip.kmDifference > 0 ? '+' : ''}
                        {formatNum(trip.kmDifference, 1)} km
                      </div>
                      <div className="text-[11px] font-sans text-slate-500">
                        {trip.kmStatusLabel}
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        {trip.fatigueStatus === 'risiko' && (
                          <ShieldAlert className="w-3.5 h-3.5 text-red-600 shrink-0" />
                        )}
                        {trip.fatigueStatus === 'waspada' && (
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        )}
                        <span
                          className={`font-mono tabular-nums text-xs font-semibold ${
                            trip.fatigueStatus === 'risiko'
                              ? 'text-red-700'
                              : trip.fatigueStatus === 'waspada'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {formatNum(trip.lamaIstirahatOff, 1)} j · {trip.fatigueLabel}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-500">
                        Siap: {trip.jamKembaliBekerja}
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      {trip.bottleneckSegment ? (
                        <div>
                          <div className="text-xs font-medium text-slate-800">
                            {trip.bottleneckSegment.shortLabel}
                          </div>
                          <div className="text-[11px] font-mono tabular-nums text-slate-500">
                            {formatNum(trip.bottleneckSegment.hours ?? 0, 2)} jam
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTrip(trip);
                        }}
                        className="px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors"
                      >
                        Rincian
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="p-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-3">
          <span className="tabular-nums">
            Halaman <strong className="text-slate-900">{safePage}</strong> dari{' '}
            <strong className="text-slate-900">{totalPages}</strong> ({filteredAndSorted.length} baris)
          </span>
          <label className="inline-flex items-center gap-1.5">
            <span>Baris:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="px-2 py-1 border border-slate-200 rounded-md bg-white text-slate-900 text-xs"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="min-h-[38px] min-w-[38px] px-3 py-1.5 border border-slate-200 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Sebelumnya</span>
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="min-h-[38px] min-w-[38px] px-3 py-1.5 border border-slate-200 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1"
          >
            <span>Berikutnya</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
