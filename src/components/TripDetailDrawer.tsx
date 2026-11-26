import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, Gauge, ShieldAlert, X } from 'lucide-react';
import { ProcessedTrip } from '../types/logistics';
import { formatDateId, formatDurationText, formatInt, formatNum } from '../utils/logisticsCalculations';

interface TripDetailDrawerProps {
  trip: ProcessedTrip | null;
  onClose: () => void;
}

export const TripDetailDrawer: React.FC<TripDetailDrawerProps> = ({ trip, onClose }) => {
  if (!trip) return null;

  const checkpoints = [
    { label: 'Jam Keluar dari Depo', time: trip.jamKeluarDepo },
    { label: 'Jam Tiba di LOBP', time: trip.jamTibaLobp },
    { label: 'Jam Berangkat dari WH / Customer', time: trip.jamBerangkatWhCustomer },
    { label: 'Jam Tiba di Port (Jika pengiriman ke Port)', time: trip.jamTibaPort },
    { label: 'Jam berangkat dari Port menuju Garasi', time: trip.jamBerangkatPortGarasi },
    { label: 'Jam tiba di garasi', time: trip.jamTibaGarasi },
    { label: 'Jam Pulang dari Garasi (Out)', time: trip.jamPulangGarasi },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end bg-slate-900/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-xl bg-white rounded-t-2xl md:rounded-none md:rounded-l-2xl border-t md:border-l border-slate-200 max-h-[90vh] md:max-h-screen flex flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label={`Detail Trip ${trip.id}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab bar */}
        <div className="md:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3" />

        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-mono text-slate-500">
              {trip.id} · {formatDateId(trip.tanggal)} · {trip.area}
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mt-0.5">
              {trip.namaDriver} — <span className="font-mono">{trip.noPol}</span>
            </h3>
            {trip.tujuanCustomer && (
              <p className="text-xs text-slate-600 mt-0.5">{trip.tujuanCustomer}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            aria-label="Tutup detail trip"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-6">
          {/* 5 Core Metrics */}
          <div>
            <h4 className="text-xs font-semibold text-slate-500 mb-2.5">
              Ringkasan Metrik DH & WH
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5 font-mono tabular-nums">
              <div>
                <div className="text-[11px] font-sans text-slate-500">Total Waktu Tunggu (Sesuai Trip Plan)</div>
                <div className={`text-base font-bold ${trip.highWaitAnomaly ? 'text-amber-700' : 'text-slate-900'}`}>
                  {formatNum(trip.totalWaktuTunggu, 1)} jam
                </div>
              </div>
              <div>
                <div className="text-[11px] font-sans text-slate-500">WH / Total WH</div>
                <div className="text-base font-bold text-slate-900">
                  {formatNum(trip.wh, 1)} / {formatNum(trip.totalWh, 1)} j
                </div>
              </div>
              <div>
                <div className="text-[11px] font-sans text-slate-500">Aktual Total DH</div>
                <div className="text-base font-bold text-slate-900">
                  {formatNum(trip.aktualTotalDh, 1)} jam
                </div>
              </div>
              <div>
                <div className="text-[11px] font-sans text-slate-500">Aktual KM yang ditempuh</div>
                <div className="text-base font-bold text-slate-900">
                  {formatInt(trip.aktualKm)} km
                </div>
              </div>
              <div>
                <div className="text-[11px] font-sans text-slate-500">Total Durasi Rute</div>
                <div className="text-base font-bold text-slate-900">
                  {formatDurationText(trip.totalTrackedHours)}
                </div>
              </div>
            </div>
          </div>

          {/* Fatigue Check */}
          <div>
            <h4 className="text-xs font-semibold text-slate-500 mb-2.5">
              Kontrol Keselamatan / Fatigue Driver
            </h4>
            <div className="border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500">Lama waktu istirahat (off) sebelum bekerja</div>
                <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatNum(trip.lamaIstirahatOff, 1)} jam
                </div>
                <div className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-600">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  Jam dapat kembali bekerja Selanjutnya:{' '}
                  <strong className="font-mono text-slate-900">{trip.jamKembaliBekerja}</strong>
                </div>
              </div>
              <div>
                {trip.fatigueStatus === 'aman' && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    Aman (≥ 8 jam)
                  </span>
                )}
                {trip.fatigueStatus === 'waspada' && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-700" />
                    Waspada (6–8 jam)
                  </span>
                )}
                {trip.fatigueStatus === 'risiko' && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                    <ShieldAlert className="w-4 h-4 text-red-700" />
                    Risiko Fatigue (&lt; 6 jam)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Validasi KM */}
          <div>
            <h4 className="text-xs font-semibold text-slate-500 mb-2.5">
              Validasi KM Truk keluar (Out) & masuk Garasi (In) vs Aktual KM
            </h4>
            <div className="border border-slate-200 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
              <div>
                <div className="text-[11px] font-sans text-slate-500">KM Truk keluar (Out)</div>
                <div className="text-sm font-semibold text-slate-900">{formatInt(trip.kmOut)}</div>
              </div>
              <div>
                <div className="text-[11px] font-sans text-slate-500">KM (In) masuk Garasi</div>
                <div className="text-sm font-semibold text-slate-900">{formatInt(trip.kmIn)}</div>
              </div>
              <div>
                <div className="text-[11px] font-sans text-slate-500">Selisih Odometer</div>
                <div className="text-sm font-semibold text-slate-900">{formatInt(trip.odometerKm)} km</div>
              </div>
              <div>
                <div className="text-[11px] font-sans text-slate-500">Deviasi vs Aktual</div>
                <div
                  className={`text-sm font-bold inline-flex items-center gap-1 ${
                    trip.kmStatus === 'anomali'
                      ? 'text-red-700'
                      : trip.kmStatus === 'deviasi'
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                  }`}
                >
                  <Gauge className="w-3.5 h-3.5" />
                  {trip.kmDifference > 0 ? '+' : ''}
                  {formatNum(trip.kmDifference, 1)} km
                </div>
              </div>
            </div>
          </div>

          {/* 7-Point Route Timeline */}
          <div>
            <h4 className="text-xs font-semibold text-slate-500 mb-2.5">
              Timeline 7 Titik Kritis Rute
            </h4>
            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
              {checkpoints.map((cp, idx) => {
                const segAfter = trip.segments[idx];
                const isBottleneck =
                  segAfter &&
                  trip.bottleneckSegment &&
                  segAfter.key === trip.bottleneckSegment.key;

                return (
                  <div key={cp.label} className="p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-800">
                        {idx + 1}. {cp.label}
                      </span>
                      <span className="text-sm font-mono font-semibold tabular-nums text-slate-900">
                        {cp.time || '—'}
                      </span>
                    </div>
                    {segAfter && (
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 pl-4">
                        <span>↳ {segAfter.shortLabel}</span>
                        <span
                          className={`font-mono tabular-nums ${
                            isBottleneck ? 'font-semibold text-amber-700' : 'text-slate-600'
                          }`}
                        >
                          {formatDurationText(segAfter.hours)}
                          {isBottleneck ? ' (Segmen Terlama)' : ''}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
