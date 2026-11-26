import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Gauge, Route } from 'lucide-react';
import { ProcessedTrip } from '../types/logistics';
import {
  formatDateId,
  formatDurationText,
  formatInt,
  formatNum,
  summarizeSegments,
} from '../utils/logisticsCalculations';

interface RouteBottleneckAndKmSectionProps {
  trips: ProcessedTrip[];
  onSelectTrip: (trip: ProcessedTrip) => void;
}

export const RouteBottleneckAndKmSection: React.FC<RouteBottleneckAndKmSectionProps> = ({
  trips,
  onSelectTrip,
}) => {
  const [kmFilter, setKmFilter] = useState<'semua' | 'selisih'>('semua');

  const segmentSummary = useMemo(() => summarizeSegments(trips), [trips]);

  const bottleneck = useMemo(
    () => segmentSummary.find((s) => s.isBottleneck) ?? null,
    [segmentSummary]
  );

  const totalAvgRouteHours = useMemo(
    () => segmentSummary.reduce((acc, s) => acc + s.avgHours, 0),
    [segmentSummary]
  );

  const kmAudit = useMemo(() => {
    let sesuai = 0;
    let deviasi = 0;
    let anomali = 0;
    let totalOdo = 0;
    let totalAktual = 0;

    for (const t of trips) {
      totalOdo += t.odometerKm;
      totalAktual += t.aktualKm;
      if (t.kmStatus === 'sesuai') sesuai += 1;
      else if (t.kmStatus === 'deviasi') deviasi += 1;
      else anomali += 1;
    }

    const totalSelisih = Math.round((totalOdo - totalAktual) * 10) / 10;

    const list =
      kmFilter === 'selisih'
        ? trips.filter((t) => t.kmStatus !== 'sesuai')
        : trips;

    const sortedList = [...list].sort((a, b) => b.absKmDifference - a.absKmDifference);

    return {
      sesuai,
      deviasi,
      anomali,
      totalOdo,
      totalAktual,
      totalSelisih,
      sortedList,
    };
  }, [trips, kmFilter]);

  return (
    <section
      aria-label="Audit Titik Kritis Rute dan Validasi KM"
      className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch"
    >
      {/* Left: Bottleneck Check (7 cols on desktop) */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 sm:p-6 flex flex-col justify-between">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <Route className="w-4 h-4 text-emerald-700 shrink-0" />
                <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
                  Audit Titik Kritis Rute (Bottleneck Check)
                </h2>
              </div>
              <p className="text-sm text-slate-600 mt-0.5">
                Rata-rata durasi per segmen dari keluar Depo hingga pulang dari Garasi.
              </p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <div className="text-xs text-slate-500">Total Siklus Rata-rata</div>
              <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                {formatDurationText(totalAvgRouteHours)}
              </div>
            </div>
          </div>

          {/* Bottleneck Highlight Strip */}
          {bottleneck && (
            <div className="mt-4 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs text-amber-950">
                <span className="font-semibold">Titik Antrean / Macet Terlama: </span>
                <span>{bottleneck.label}</span>
              </div>
              <div className="text-xs font-mono tabular-nums text-amber-900 whitespace-nowrap">
                Rata-rata <strong>{formatNum(bottleneck.avgHours, 2)} jam</strong> ({bottleneck.sharePercent}% siklus · maks {formatNum(bottleneck.maxHours, 1)} jam)
              </div>
            </div>
          )}

          {/* 6 Segment Timeline Bars */}
          {trips.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Tidak ada data segmen rute untuk filter saat ini.
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {segmentSummary.map((seg, idx) => {
                const barWidth =
                  bottleneck && bottleneck.avgHours > 0
                    ? Math.max((seg.avgHours / bottleneck.avgHours) * 100, seg.avgHours > 0 ? 4 : 0)
                    : 0;

                return (
                  <div key={seg.key} className="space-y-1.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                          0{idx + 1}.
                        </span>
                        <span className="font-medium text-slate-900 truncate">
                          {seg.label}
                        </span>
                        <span className="text-[11px] text-slate-500 shrink-0">
                          · {seg.type === 'dwell' ? 'Antrean/Proses' : 'Perjalanan'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 font-mono tabular-nums text-xs shrink-0">
                        <span className={seg.isBottleneck ? 'font-bold text-amber-700' : 'font-semibold text-slate-900'}>
                          {formatNum(seg.avgHours, 2)} jam
                        </span>
                        <span className="text-slate-400">
                          (maks {formatNum(seg.maxHours, 1)}j · {seg.sharePercent}%)
                        </span>
                      </div>
                    </div>

                    <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          seg.isBottleneck
                            ? 'bg-amber-500'
                            : seg.type === 'dwell'
                            ? 'bg-emerald-950'
                            : 'bg-emerald-700'
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Checkpoint legend */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-700 inline-block" aria-hidden="true" />
              Segmen Transit
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-950 inline-block" aria-hidden="true" />
              Segmen Proses / Dwell
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" aria-hidden="true" />
              Bottleneck Terlama
            </span>
          </div>
          <span>7 titik waktu · 6 segmen</span>
        </div>
      </div>

      {/* Right: Validasi KM Out/In vs Aktual KM (5 cols on desktop) */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 sm:p-6 flex flex-col">
        <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-emerald-700 shrink-0" />
              <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
                Validasi KM (Out / In)
              </h2>
            </div>
            <p className="text-sm text-slate-600 mt-0.5">
              Selisih KM (In) − KM Truk keluar dari Garasi (Out) terhadap Aktual KM yang ditempuh.
            </p>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-3 gap-3 py-4 border-b border-slate-100">
          <div>
            <div className="text-xs text-slate-500">Total Odometer</div>
            <div className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5">
              {formatInt(kmAudit.totalOdo)} km
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Aktual KM yang ditempuh</div>
            <div className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5">
              {formatInt(kmAudit.totalAktual)} km
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Total Selisih</div>
            <div
              className={`text-base font-bold font-mono tabular-nums mt-0.5 ${
                Math.abs(kmAudit.totalSelisih) > 50 ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {kmAudit.totalSelisih > 0 ? '+' : ''}
              {formatNum(kmAudit.totalSelisih, 1)} km
            </div>
          </div>
        </div>

        {/* Filter toggle */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-slate-600 font-mono tabular-nums">
            <span className="text-emerald-700 font-semibold">{kmAudit.sesuai}</span> Sesuai ·{' '}
            <span className="text-amber-700 font-semibold">{kmAudit.deviasi}</span> Deviasi ·{' '}
            <span className="text-red-700 font-semibold">{kmAudit.anomali}</span> Anomali
          </div>

          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setKmFilter('semua')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors min-h-[32px] ${
                kmFilter === 'semua' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Semua
            </button>
            <button
              type="button"
              onClick={() => setKmFilter('selisih')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors min-h-[32px] ${
                kmFilter === 'selisih' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Hanya Selisih ({kmAudit.deviasi + kmAudit.anomali})
            </button>
          </div>
        </div>

        {/* KM Audit List */}
        <div className="mt-3 divide-y divide-slate-100 max-h-[300px] overflow-y-auto pr-1 flex-1">
          {kmAudit.sortedList.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Semua trip memiliki KM yang sesuai dengan odometer garasi.
            </div>
          ) : (
            kmAudit.sortedList.slice(0, 10).map((trip) => (
              <button
                key={trip.id}
                type="button"
                onClick={() => onSelectTrip(trip)}
                className="w-full text-left py-2.5 px-2 hover:bg-slate-50 rounded-lg transition-colors flex items-center justify-between gap-3 min-h-[54px]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 truncate">
                      {trip.namaDriver}
                    </span>
                    <span className="font-mono text-slate-500 shrink-0">{trip.noPol}</span>
                    <span className="text-slate-400 shrink-0">· {formatDateId(trip.tanggal)}</span>
                  </div>
                  <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-600">
                    Out {formatInt(trip.kmOut)} → In {formatInt(trip.kmIn)} ={' '}
                    <strong className="text-slate-900">{formatInt(trip.odometerKm)} km</strong>{' '}
                    (Aktual {formatInt(trip.aktualKm)} km)
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div
                    className={`inline-flex items-center gap-1 text-xs font-mono font-semibold tabular-nums px-2 py-0.5 rounded-md border ${
                      trip.kmStatus === 'anomali'
                        ? 'text-red-800 bg-red-50 border-red-200'
                        : trip.kmStatus === 'deviasi'
                        ? 'text-amber-800 bg-amber-50 border-amber-200'
                        : 'text-emerald-800 bg-emerald-50 border-emerald-200'
                    }`}
                  >
                    {trip.kmStatus === 'sesuai' ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                    ) : (
                      <AlertCircle className="w-3 h-3" />
                    )}
                    <span>
                      {trip.kmDifference > 0 ? '+' : ''}
                      {formatNum(trip.kmDifference, 1)} km
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{trip.kmStatusLabel}</div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </section>
  );
};
