import React, { useMemo, useState } from 'react';
import { ProcessedTrip } from '../types/logistics';
import { formatDateId, formatInt, formatNum } from '../utils/logisticsCalculations';

interface KpiAndTrendSectionProps {
  trips: ProcessedTrip[];
}

type ChartGroupMode = 'tanggal' | 'area' | 'driver';

interface ChartPoint {
  key: string;
  label: string;
  subLabel: string;
  wh: number;
  totalWh: number;
  dh: number;
  wait: number;
  km: number;
  count: number;
}

export const KpiAndTrendSection: React.FC<KpiAndTrendSectionProps> = ({ trips }) => {
  const [groupMode, setGroupMode] = useState<ChartGroupMode>('tanggal');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const metrics = useMemo(() => {
    const count = trips.length;
    if (count === 0) {
      return {
        count: 0,
        waitTotal: 0,
        waitAvg: 0,
        whTotal: 0,
        whAvg: 0,
        totalWhTotal: 0,
        totalWhAvg: 0,
        dhTotal: 0,
        dhAvg: 0,
        kmTotal: 0,
        kmAvg: 0,
      };
    }

    const sums = trips.reduce(
      (acc, t) => {
        acc.wait += t.totalWaktuTunggu;
        acc.wh += t.wh;
        acc.totalWh += t.totalWh;
        acc.dh += t.aktualTotalDh;
        acc.km += t.aktualKm;
        return acc;
      },
      { wait: 0, wh: 0, totalWh: 0, dh: 0, km: 0 }
    );

    return {
      count,
      waitTotal: sums.wait,
      waitAvg: sums.wait / count,
      whTotal: sums.wh,
      whAvg: sums.wh / count,
      totalWhTotal: sums.totalWh,
      totalWhAvg: sums.totalWh / count,
      dhTotal: sums.dh,
      dhAvg: sums.dh / count,
      kmTotal: sums.km,
      kmAvg: sums.km / count,
    };
  }, [trips]);

  const chartData: ChartPoint[] = useMemo(() => {
    const map = new Map<string, ChartPoint>();
    for (const t of trips) {
      let key = t.tanggal;
      let label = formatDateId(t.tanggal).replace(/\s\d{4}$/, '');
      let subLabel = t.tanggal;

      if (groupMode === 'area') {
        key = t.area;
        label = t.area;
        subLabel = `Area ${t.area}`;
      } else if (groupMode === 'driver') {
        key = t.namaDriver;
        label = t.namaDriver.split(' ')[0];
        subLabel = `${t.namaDriver} (${t.noPol})`;
      }

      const existing = map.get(key);
      if (existing) {
        existing.wh += t.wh;
        existing.totalWh += t.totalWh;
        existing.dh += t.aktualTotalDh;
        existing.wait += t.totalWaktuTunggu;
        existing.km += t.aktualKm;
        existing.count += 1;
      } else {
        map.set(key, {
          key,
          label,
          subLabel,
          wh: t.wh,
          totalWh: t.totalWh,
          dh: t.aktualTotalDh,
          wait: t.totalWaktuTunggu,
          km: t.aktualKm,
          count: 1,
        });
      }
    }

    const arr = Array.from(map.values());
    if (groupMode === 'tanggal') {
      arr.sort((a, b) => a.key.localeCompare(b.key));
    } else {
      arr.sort((a, b) => b.wh + b.wait - (a.wh + a.wait));
    }
    return arr;
  }, [trips, groupMode]);

  const maxChartHours = useMemo(() => {
    let max = 10;
    for (const p of chartData) {
      const m = Math.max(p.wh, p.dh, p.wait);
      if (m > max) max = m;
    }
    return Math.ceil(max / 5) * 5;
  }, [chartData]);

  const kpiCards = [
    {
      title: 'Total Waktu Tunggu',
      subtitle: 'Sesuai Trip Plan',
      totalValue: `${formatNum(metrics.waitTotal, 1)} jam`,
      avgValue: `Rata-rata ${formatNum(metrics.waitAvg, 2)} jam/trip`,
      highlight: metrics.waitAvg >= 3.5 ? 'text-amber-700' : 'text-slate-900',
    },
    {
      title: 'WH',
      subtitle: 'Working Hours per trip',
      totalValue: `${formatNum(metrics.whTotal, 1)} jam`,
      avgValue: `Rata-rata ${formatNum(metrics.whAvg, 2)} jam/trip`,
      highlight: 'text-slate-900',
    },
    {
      title: 'Total WH',
      subtitle: 'Akumulasi jam kerja total',
      totalValue: `${formatNum(metrics.totalWhTotal, 1)} jam`,
      avgValue: `Rata-rata ${formatNum(metrics.totalWhAvg, 2)} jam/trip`,
      highlight: 'text-slate-900',
    },
    {
      title: 'Aktual Total DH',
      subtitle: 'Driving Hours aktual',
      totalValue: `${formatNum(metrics.dhTotal, 1)} jam`,
      avgValue: `Rata-rata ${formatNum(metrics.dhAvg, 2)} jam/trip`,
      highlight: 'text-slate-900',
    },
    {
      title: 'Aktual KM yang ditempuh',
      subtitle: 'Jarak tempuh pengiriman',
      totalValue: `${formatInt(metrics.kmTotal)} km`,
      avgValue: `Rata-rata ${formatNum(metrics.kmAvg, 1)} km/trip`,
      highlight: 'text-slate-900',
    },
  ];

  const activePoint =
    activeIndex !== null && chartData[activeIndex] ? chartData[activeIndex] : null;

  return (
    <section aria-label="5 Metrik Utama dan Grafik Perbandingan" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
            Ringkasan 5 Metrik Operasional (DH & WH)
          </h2>
          <p className="text-sm text-slate-600">
            Akumulasi total dan rata-rata per trip dari data pengiriman terfilter.
          </p>
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          Basis kalkulasi: {metrics.count} trip operasional
        </p>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        {kpiCards.map((card) => (
          <div
            key={card.title}
            className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between"
          >
            <div>
              <h3 className="text-sm font-medium text-slate-900">{card.title}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{card.subtitle}</p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100">
              <div className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${card.highlight}`}>
                {card.totalValue}
              </div>
              <div className="text-xs text-slate-600 font-mono tabular-nums mt-1">
                {card.avgValue}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Comparison Chart: WH vs Aktual Total DH vs Waktu Tunggu */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Perbandingan WH vs Aktual Total DH vs Waktu Tunggu
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Ketuk atau arahkan kursor ke batang grafik untuk memeriksa rincian jam per kelompok.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-4">
            {/* Legend */}
            <div className="flex items-center gap-4 text-xs text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-700 inline-block" aria-hidden="true" />
                WH
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-950 inline-block" aria-hidden="true" />
                Aktual Total DH
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" aria-hidden="true" />
                Total Waktu Tunggu
              </span>
            </div>

            {/* Grouping Switcher */}
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg" role="tablist" aria-label="Mode pengelompokan grafik">
              {(
                [
                  { id: 'tanggal', label: 'Per Tanggal' },
                  { id: 'area', label: 'Per Area' },
                  { id: 'driver', label: 'Per Driver' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={groupMode === tab.id}
                  onClick={() => {
                    setGroupMode(tab.id);
                    setActiveIndex(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                    groupMode === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Active Inspection Strip (always visible without jitter) */}
        <div className="mt-3 min-h-[32px] flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
          {activePoint ? (
            <>
              <span className="font-semibold text-slate-900">
                {activePoint.subLabel} · {activePoint.count} trip
              </span>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums text-slate-700">
                <span>
                  WH: <strong className="text-emerald-700">{formatNum(activePoint.wh, 1)} j</strong>
                </span>
                <span>
                  Aktual DH: <strong className="text-emerald-950">{formatNum(activePoint.dh, 1)} j</strong>
                </span>
                <span>
                  Waktu Tunggu: <strong className="text-amber-700">{formatNum(activePoint.wait, 1)} j</strong>
                </span>
                <span>
                  Total WH: <strong className="text-slate-900">{formatNum(activePoint.totalWh, 1)} j</strong>
                </span>
                <span>
                  KM: <strong className="text-slate-900">{formatInt(activePoint.km)} km</strong>
                </span>
              </div>
            </>
          ) : (
            <span className="text-slate-500">
              Pilih salah satu batang pada grafik di bawah untuk melihat rincian WH, DH, Waktu Tunggu, dan KM.
            </span>
          )}
        </div>

        {/* Chart Area */}
        {chartData.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Tidak ada data yang sesuai dengan filter saat ini.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto pb-2">
            <div
              className="min-w-[540px]"
              style={{
                minWidth: chartData.length > 8 ? `${chartData.length * 76}px` : '100%',
              }}
            >
              {/* Chart Canvas */}
              <div className="relative h-60 flex items-end gap-2 sm:gap-3 pt-6 pb-8 px-2 border-b border-slate-200">
                {/* Horizontal gridlines */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                  const val = Math.round(maxChartHours * ratio);
                  return (
                    <div
                      key={ratio}
                      className="absolute left-0 right-0 border-t border-dashed border-slate-100 pointer-events-none flex items-center"
                      style={{ bottom: `${32 + ratio * 184}px` }}
                    >
                      <span className="text-[11px] font-mono tabular-nums text-slate-400 bg-white pr-1.5 -translate-y-1/2">
                        {val}j
                      </span>
                    </div>
                  );
                })}

                {/* Grouped Bars */}
                <div className="relative z-10 flex-1 h-[184px] flex items-end justify-around gap-2 pl-8">
                  {chartData.map((point, idx) => {
                    const whH = Math.max((point.wh / maxChartHours) * 184, point.wh > 0 ? 4 : 0);
                    const dhH = Math.max((point.dh / maxChartHours) * 184, point.dh > 0 ? 4 : 0);
                    const waitH = Math.max((point.wait / maxChartHours) * 184, point.wait > 0 ? 4 : 0);
                    const isSelected = activeIndex === idx;

                    return (
                      <button
                        key={point.key}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onFocus={() => setActiveIndex(idx)}
                        onClick={() => setActiveIndex(idx)}
                        className={`group flex-1 max-w-[78px] flex flex-col items-center justify-end h-full rounded-lg px-1 pt-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                          isSelected ? 'bg-emerald-50/80' : 'hover:bg-emerald-50/40'
                        }`}
                        aria-label={`${point.subLabel}: WH ${formatNum(point.wh, 1)} jam, DH ${formatNum(point.dh, 1)} jam, Tunggu ${formatNum(point.wait, 1)} jam`}
                      >
                        <div className="w-full flex items-end justify-center gap-1 h-[184px]">
                          <div
                            className="w-3 sm:w-3.5 bg-emerald-700 rounded-t-xs transition-opacity"
                            style={{ height: `${whH}px` }}
                            title={`WH: ${formatNum(point.wh, 1)} jam`}
                          />
                          <div
                            className="w-3 sm:w-3.5 bg-emerald-950 rounded-t-xs transition-opacity"
                            style={{ height: `${dhH}px` }}
                            title={`Aktual DH: ${formatNum(point.dh, 1)} jam`}
                          />
                          <div
                            className="w-3 sm:w-3.5 bg-amber-500 rounded-t-xs transition-opacity"
                            style={{ height: `${waitH}px` }}
                            title={`Waktu Tunggu: ${formatNum(point.wait, 1)} jam`}
                          />
                        </div>
                        <span className="mt-2 text-[11px] font-medium text-slate-700 truncate max-w-full whitespace-nowrap">
                          {point.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
