import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import { FatigueStatus, ProcessedTrip } from '../types/logistics';
import { formatDateId, formatNum } from '../utils/logisticsCalculations';

interface FatigueMonitorSectionProps {
  trips: ProcessedTrip[];
  onSelectTrip: (trip: ProcessedTrip) => void;
}

export const FatigueMonitorSection: React.FC<FatigueMonitorSectionProps> = ({
  trips,
  onSelectTrip,
}) => {
  const [tierFilter, setTierFilter] = useState<'semua' | FatigueStatus>('semua');

  const summary = useMemo(() => {
    let aman = 0;
    let waspada = 0;
    let risiko = 0;
    let totalOff = 0;

    for (const t of trips) {
      totalOff += t.lamaIstirahatOff;
      if (t.fatigueStatus === 'aman') aman += 1;
      else if (t.fatigueStatus === 'waspada') waspada += 1;
      else risiko += 1;
    }

    const total = trips.length;
    const avgOff = total > 0 ? totalOff / total : 0;
    const safeRate = total > 0 ? (aman / total) * 100 : 0;

    return { aman, waspada, risiko, total, avgOff, safeRate };
  }, [trips]);

  const sortedTrips = useMemo(() => {
    const filtered =
      tierFilter === 'semua'
        ? trips
        : trips.filter((t) => t.fatigueStatus === tierFilter);
    // Prioritize Risiko Fatigue -> Waspada -> Aman (lowest rest hours first)
    return [...filtered].sort((a, b) => a.lamaIstirahatOff - b.lamaIstirahatOff);
  }, [trips, tierFilter]);

  const getStatusBadge = (status: FatigueStatus) => {
    if (status === 'aman') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-0.5 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
          Aman
        </span>
      );
    }
    if (status === 'waspada') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2 py-0.5 whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          Waspada
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-800 bg-red-50 border border-red-200 rounded-md px-2 py-0.5 whitespace-nowrap">
        <ShieldAlert className="w-3.5 h-3.5 text-red-700 shrink-0" />
        Risiko Fatigue
      </span>
    );
  };

  return (
    <section aria-label="Kontrol Keselamatan dan Fatigue Driver" className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
            Kontrol Keselamatan & Fatigue Driver
          </h2>
          <p className="text-sm text-slate-600">
            Pemantauan lama waktu istirahat (off) sebelum bekerja dan jadwal kembali bertugas berikutnya.
          </p>
        </div>

        {/* Interactive Status Tier Filter */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto" role="tablist" aria-label="Filter status fatigue">
          {(
            [
              { id: 'semua', label: `Semua (${summary.total})` },
              { id: 'risiko', label: `Risiko <6j (${summary.risiko})` },
              { id: 'waspada', label: `Waspada 6–8j (${summary.waspada})` },
              { id: 'aman', label: `Aman ≥8j (${summary.aman})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tierFilter === tab.id}
              onClick={() => setTierFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                tierFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-4 border-b border-slate-100">
        <div>
          <div className="text-xs text-slate-500">Aman (Istirahat ≥ 8 jam)</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold font-mono tabular-nums text-emerald-700">
              {summary.aman} trip
            </span>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              ({formatNum(summary.safeRate, 0)}%)
            </span>
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Waspada (Istirahat 6–8 jam)</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold font-mono tabular-nums text-amber-700">
              {summary.waspada} trip
            </span>
            <span className="text-xs text-slate-500">Perlu pemantauan shift</span>
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Risiko Fatigue (Istirahat &lt; 6 jam)</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold font-mono tabular-nums text-red-700">
              {summary.risiko} trip
            </span>
            <span className="text-xs text-slate-500">Tunda penugasan</span>
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Rata-rata Lama waktu istirahat (off)</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold font-mono tabular-nums text-slate-900">
              {formatNum(summary.avgOff, 1)} jam
            </span>
            <span className="text-xs text-slate-500">Standar min. 8 jam</span>
          </div>
        </div>
      </div>

      {/* Distribution Bar */}
      {summary.total > 0 && (
        <div className="mt-4">
          <div className="h-2.5 w-full rounded-full overflow-hidden bg-slate-100 flex">
            {summary.risiko > 0 && (
              <div
                className="bg-red-600 h-full"
                style={{ width: `${(summary.risiko / summary.total) * 100}%` }}
                title={`Risiko Fatigue: ${summary.risiko} trip`}
              />
            )}
            {summary.waspada > 0 && (
              <div
                className="bg-amber-500 h-full"
                style={{ width: `${(summary.waspada / summary.total) * 100}%` }}
                title={`Waspada: ${summary.waspada} trip`}
              />
            )}
            {summary.aman > 0 && (
              <div
                className="bg-emerald-600 h-full"
                style={{ width: `${(summary.aman / summary.total) * 100}%` }}
                title={`Aman: ${summary.aman} trip`}
              />
            )}
          </div>
        </div>
      )}

      {/* Driver Fatigue List */}
      <div className="mt-4">
        {sortedTrips.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            Tidak ada driver pada kategori fatigue yang dipilih.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-[360px] overflow-y-auto pr-1">
            {sortedTrips.slice(0, 12).map((trip) => (
              <button
                key={trip.id}
                type="button"
                onClick={() => onSelectTrip(trip)}
                className="w-full text-left py-3 px-2 sm:px-3 hover:bg-slate-50 rounded-lg transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-h-[56px]"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-slate-900">
                      {trip.namaDriver}
                    </span>
                    <span className="text-xs font-mono text-slate-600">
                      {trip.noPol}
                    </span>
                    <span className="text-xs text-slate-400" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs text-slate-600">{trip.area}</span>
                    <span className="text-xs text-slate-400" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {formatDateId(trip.tanggal)}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span>
                      Lama waktu istirahat (off):{' '}
                      <strong className="font-mono tabular-nums text-slate-900">
                        {formatNum(trip.lamaIstirahatOff, 1)} jam
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      Jam dapat kembali bekerja Selanjutnya:{' '}
                      <strong className="font-mono tabular-nums text-slate-900">
                        {trip.jamKembaliBekerja}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  {getStatusBadge(trip.fatigueStatus)}
                </div>
              </button>
            ))}
          </div>
        )}
        {sortedTrips.length > 12 && (
          <p className="mt-2 text-xs text-slate-500 text-right">
            Menampilkan 12 prioritas teratas dari {sortedTrips.length} trip. Lihat tabel riwayat di bawah untuk daftar lengkap.
          </p>
        )}
      </div>
    </section>
  );
};
