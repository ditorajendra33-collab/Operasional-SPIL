import React, { useState } from 'react';
import { Filter, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { FilterState } from '../types/logistics';

interface GlobalFilterBarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  options: {
    areas: string[];
    bulans: string[];
    tanggals: string[];
    drivers: string[];
    noPols: string[];
  };
  totalCount: number;
  filteredCount: number;
}

export const GlobalFilterBar: React.FC<GlobalFilterBarProps> = ({
  filters,
  onChange,
  onReset,
  options,
  totalCount,
  filteredCount,
}) => {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const activeFilterCount = [
    filters.area,
    filters.bulan,
    filters.tanggal,
    filters.namaDriver,
    filters.noPol,
  ].filter(Boolean).length;

  const updateField = (key: keyof FilterState, value: string) => {
    onChange({ ...filters, [key]: value });
  };

  const renderSelects = (isMobile = false) => (
    <div className={isMobile ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3'}>
      <label className="block">
        <span className="block text-xs font-medium text-slate-600 mb-1">Area</span>
        <select
          value={filters.area}
          onChange={(e) => updateField('area', e.target.value)}
          className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
        >
          <option value="">Semua Area</option>
          {options.areas.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="block text-xs font-medium text-slate-600 mb-1">Bulan</span>
        <select
          value={filters.bulan}
          onChange={(e) => updateField('bulan', e.target.value)}
          className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
        >
          <option value="">Semua Bulan</option>
          {options.bulans.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="block text-xs font-medium text-slate-600 mb-1">Tanggal</span>
        <select
          value={filters.tanggal}
          onChange={(e) => updateField('tanggal', e.target.value)}
          className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
        >
          <option value="">Semua Tanggal</option>
          {options.tanggals.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="block text-xs font-medium text-slate-600 mb-1">Nama Driver</span>
        <select
          value={filters.namaDriver}
          onChange={(e) => updateField('namaDriver', e.target.value)}
          className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
        >
          <option value="">Semua Driver</option>
          {options.drivers.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="block text-xs font-medium text-slate-600 mb-1">No Pol</span>
        <select
          value={filters.noPol}
          onChange={(e) => updateField('noPol', e.target.value)}
          className="w-full min-h-[42px] px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
        >
          <option value="">Semua No Pol</option>
          {options.noPols.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
    </div>
  );

  return (
    <section aria-label="Filter Dimensi dan Identitas Utama" className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
      {/* Top row: Search + Mobile filter trigger + Counter + Reset */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div className="relative flex-1 max-w-xl">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => updateField('search', e.target.value)}
            placeholder="Cari cepat driver, No Pol, area, tujuan, atau ID trip..."
            aria-label="Pencarian cepat data pengiriman"
            className="w-full min-h-[44px] pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
          />
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          <p className="text-xs text-slate-600 tabular-nums whitespace-nowrap">
            Menampilkan <span className="font-semibold text-slate-900">{filteredCount}</span> dari{' '}
            <span className="font-semibold text-slate-900">{totalCount}</span> trip
          </p>

          <div className="flex items-center gap-2">
            {/* Mobile Filter Drawer Button */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="md:hidden inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            </button>

            {(activeFilterCount > 0 || filters.search) && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 min-h-[44px] md:min-h-[38px] px-3 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Desktop / Tablet Slicers */}
      <div className="hidden md:block mt-4 pt-4 border-t border-slate-100">
        {renderSelects(false)}
      </div>

      {/* Active filter summary on mobile when filters are applied */}
      {activeFilterCount > 0 && (
        <div className="md:hidden mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
          <Filter className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
          {[
            filters.area && `Area: ${filters.area}`,
            filters.bulan && `Bulan: ${filters.bulan}`,
            filters.tanggal && `Tgl: ${filters.tanggal}`,
            filters.namaDriver && `Driver: ${filters.namaDriver}`,
            filters.noPol && `No Pol: ${filters.noPol}`,
          ]
            .filter(Boolean)
            .map((label, i, arr) => (
              <React.Fragment key={label as string}>
                <span className="font-medium text-slate-800">{label}</span>
                {i < arr.length - 1 && <span aria-hidden="true">·</span>}
              </React.Fragment>
            ))}
        </div>
      )}

      {/* Mobile Bottom Sheet for Global Slicers */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex items-end bg-slate-900/50 backdrop-blur-xs">
          <div
            className="w-full bg-white rounded-t-2xl border-t border-slate-200 p-5 max-h-[85vh] overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label="Filter Dimensi Pengiriman"
          >
            <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-4" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900">Filter Dimensi & Identitas</h3>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:text-slate-900 rounded-lg"
                aria-label="Tutup filter"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderSelects(true)}

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onReset();
                  setMobileDrawerOpen(false);
                }}
                className="flex-1 min-h-[44px] px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Reset Filter
              </button>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex-1 min-h-[44px] px-4 py-2.5 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
              >
                Terapkan ({filteredCount})
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
